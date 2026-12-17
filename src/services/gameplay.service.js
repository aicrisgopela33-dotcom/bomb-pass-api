const { randomInt } = require('node:crypto');
const { QueryTypes } = require('sequelize');
const AppError = require('../errors/app-error');
const { sequelize, DataTypes, Question, Choice } = require('../models');
const { GameSession } = require('../repositories/session.repository');
const { Player } = require('../repositories/player.repository');
const { Occurrence, Answer, Penalty } = require('../models/game-events')(sequelize, DataTypes);

function pointsFor(question, isCorrect, elapsedMs) {
  return isCorrect && elapsedMs <= question.time_limit_seconds * 1000 ? 10 : 0;
}

function active(seats) {
  return seats.filter((seat) => seat.player_status === 'ACTIVE');
}

function requirePlaying(session) {
  if (session.status !== 'playing') throw AppError.conflict('GAME_NOT_PLAYING', 'The game is not playing.');
}

function hostOnly(session, user) {
  if (session.host_user_id !== user.user_id && user.role !== 'ADMIN') {
    throw AppError.forbidden('FORBIDDEN', 'Only the session host may control this game.');
  }
}

async function getSession(value, transaction, preferCode = true) {
  const lock = transaction?.LOCK.UPDATE;
  const isCode = preferCode && /^[1-9]\d{5}$/.test(String(value));
  if (isCode) {
    const sessions = await GameSession.findAll({
      where: { join_code: String(value) },
      order: [['session_id', 'DESC']],
      limit: 1, transaction, lock,
    });
    if (sessions.length) return sessions[0];
    throw AppError.notFound('SESSION_NOT_FOUND', 'The session code does not exist.');
  }
  const session = await GameSession.findByPk(Number(value), { transaction, lock });
  if (!session) throw AppError.notFound('SESSION_NOT_FOUND', 'The session does not exist.');
  return session;
}

async function seatsFor(session, transaction) {
  return Player.findAll({ where: { session_id: session.session_id }, order: [['player_id', 'ASC']], transaction });
}

function byScore(a, b) {
  return b.score - a.score || a.player_id - b.player_id;
}

async function countsFor(session, transaction) {
  const rows = await sequelize.query(
    'SELECT penalties.player_id, COUNT(*)::int AS count FROM penalties JOIN players USING (player_id) WHERE players.session_id = :id GROUP BY penalties.player_id',
    { replacements: { id: session.session_id }, type: QueryTypes.SELECT, transaction },
  );
  return new Map(rows.map((row) => [row.player_id, row.count]));
}

async function finish(session, seats, reason, now, transaction) {
  const penalties = await countsFor(session, transaction);
  const byStanding = (a, b) => (
    b.score - a.score ||
    (penalties.get(a.player_id) ?? 0) - (penalties.get(b.player_id) ?? 0) ||
    a.joined_at - b.joined_at || a.player_id - b.player_id
  );
  const contenders = active(seats).sort(byStanding);
  const winner = reason === 'host_ended' ? null : contenders[0] ?? null;
  const priority = { ACTIVE: 0, FINISHED: 0, ELIMINATED: 1, JOINED: 2, FORFEITED: 3 };
  const ranks = [...seats].sort((a, b) => {
    if (a === winner || b === winner) return a === winner ? -1 : 1;
    return priority[a.player_status] - priority[b.player_status] ||
      (a.player_status === 'ELIMINATED' && b.player_status === 'ELIMINATED' ? b.eliminated_at - a.eliminated_at : 0) ||
      (a.player_status === 'FORFEITED' && b.player_status === 'FORFEITED' ? b.forfeited_at - a.forfeited_at : 0) ||
      byStanding(a, b);
  });
  for (const [index, seat] of ranks.entries()) {
    const completed = seat.player_status === 'ACTIVE';
    await seat.update({
      final_rank: index + 1,
      ...(completed ? { player_status: 'FINISHED', finished_at: now } : {}),
    }, { transaction });
  }
  await session.update({
    status: 'ended', session_end_reason: reason, ended_at: now,
    bomb_holder_player_id: null, bomb_expires_at: null, question_expires_at: null,
    winner_player_id: winner?.player_id ?? null,
  }, { transaction });
}

async function occurrenceFor(session, transaction) {
  return Occurrence.findOne({
    where: {
      session_id: session.session_id, cycle_number: session.current_cycle_number,
      question_id: session.current_question_id,
    },
    transaction,
  });
}

async function recordTimeouts(session, seats, now, transaction) {
  if (!session.question_expires_at || now < session.question_expires_at) return;
  const occurrence = await occurrenceFor(session, transaction);
  if (!occurrence) return;
  const elapsed = Math.max(0, session.question_expires_at - (session.question_started_at ?? occurrence.displayed_at));
  await Answer.bulkCreate(active(seats).map((seat) => ({
    player_id: seat.player_id, occurrence_id: occurrence.occurrence_id,
    choice_id: null, answer_status: 'TIMEOUT', elapsed_ms: elapsed, submitted_at: now,
  })), { transaction, ignoreDuplicates: true });
}

async function reconcile(session, seats, now, transaction) {
  if (session.status !== 'playing' || !session.question_started_at) return;
  await recordTimeouts(session, seats, now, transaction);
  if (now - session.started_at >= session.duration_limit_minutes * 60000) {
    return finish(session, seats, 'duration_limit', now, transaction);
  }
  if (!session.bomb_expires_at || now < session.bomb_expires_at) return;

  const holder = active(seats).find((seat) => seat.player_id === session.bomb_holder_player_id);
  if (holder) {
    await Penalty.create({ player_id: holder.player_id, reason: 'bomb_expiration', created_at: now }, { transaction });
    const penalties = await Penalty.count({ where: { player_id: holder.player_id }, transaction });
    if (penalties >= 3) {
      await holder.update({ player_status: 'ELIMINATED', eliminated_at: now }, { transaction });
    }
  }
  const remaining = active(seats);
  if (remaining.length <= 1) return finish(session, seats, 'last_player', now, transaction);
  await session.update({
    bomb_holder_player_id: (remaining.find((seat) => seat !== holder) ?? remaining[0]).player_id,
    bomb_expires_at: new Date(+now + session.bomb_time_limit_seconds * 1000),
  }, { transaction });
}

async function inSession(value, action, { preferCode = true, refresh = true } = {}) {
  const result = await sequelize.transaction(async (transaction) => {
    const session = await getSession(value, transaction, preferCode);
    const seats = await seatsFor(session, transaction);
    const now = new Date();
    if (refresh) await reconcile(session, seats, now, transaction);
    try {
      return { result: await action(session, seats, now, transaction) };
    } catch (error) {
      // Keep reconciled timeouts and game endings even when a late request is refused.
      if (error instanceof AppError) return { error };
      throw error;
    }
  });
  if (result.error) throw result.error;
  return result.result;
}

async function questionOrder(session, transaction) {
  const questions = await Question.findAll({
    where: { question_set_id: session.question_set_id },
    attributes: ['question_id', 'type'],
    transaction,
  });
  if (!questions.length || questions.some((question) => question.type !== 'multiple_choice')) {
    throw AppError.conflict('INVALID_QUESTION_SET', 'The set must contain multiple-choice questions.');
  }

  const ids = questions.map((question) => question.question_id);
  for (let i = ids.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

async function showQuestion(session, order, position, cycle, now, transaction) {
  const question = await Question.findByPk(order[position - 1], { transaction });
  await Occurrence.create({
    session_id: session.session_id, cycle_number: cycle,
    question_id: question.question_id, displayed_at: now,
  }, { transaction });
  await session.update({
    question_order: order, current_position: position, current_cycle_number: cycle,
    current_question_id: question.question_id, question_started_at: now,
    question_expires_at: new Date(+now + question.time_limit_seconds * 1000),
  }, { transaction });
}

function change(value, data, user, preferCode = true) {
  return inSession(value, async (session, seats, now, transaction) => {
    hostOnly(session, user);
    if (data.status === 'playing') {
      if (session.status !== 'waiting') throw AppError.conflict('INVALID_SESSION_STATE', 'Only a waiting game can start.');
      const joined = seats.filter((seat) => seat.player_status === 'JOINED');
      if (joined.length < 3) throw AppError.conflict('NOT_ENOUGH_PLAYERS', 'At least three players must join.');
      const order = await questionOrder(session, transaction);
      await showQuestion(session, order, 1, 1, now, transaction);
      for (const seat of joined) await seat.update({ player_status: 'ACTIVE' }, { transaction });
      await session.update({
        status: 'playing', started_at: now, bomb_holder_player_id: joined[0].player_id,
        bomb_expires_at: new Date(+now + session.bomb_time_limit_seconds * 1000),
      }, { transaction });
    } else if (data.status === 'ended') {
      if (session.status === 'ended') throw AppError.conflict('SESSION_ALREADY_ENDED', 'The game already ended.');
      await finish(session, seats, 'host_ended', now, transaction);
    } else {
      requirePlaying(session);
      const cycle = session.current_cycle_number;
      if (session.current_position === null) throw AppError.conflict('NO_CURRENT_QUESTION', 'This session has no current question clock.');
      if (data.current_cycle_number === cycle + 1 && data.current_position === 1 &&
          session.current_position === session.question_order.length) {
        await showQuestion(session, await questionOrder(session, transaction), 1, cycle + 1, now, transaction);
      } else {
        if (data.current_position !== session.current_position + 1 ||
            (data.current_cycle_number !== undefined && data.current_cycle_number !== cycle)) {
          throw AppError.conflict('NOT_NEXT_QUESTION', 'Advance one question at a time.');
        }
        if (data.current_position > session.question_order.length) {
          throw AppError.conflict('NO_MORE_QUESTIONS', 'The current cycle has no more questions.');
        }
        await showQuestion(session, session.question_order, data.current_position, cycle, now, transaction);
      }
    }
    return session;
  }, { preferCode });
}

function current(value) {
  return inSession(value, async (session, seats, now, transaction) => {
    requirePlaying(session);
    const question = await Question.findByPk(session.current_question_id, {
      attributes: { exclude: ['correct_index'] },
      include: [{ model: Choice, as: 'choices' }],
      order: [['choices', 'choice_index', 'ASC']],
      transaction,
    });
    if (!question) throw AppError.conflict('NO_CURRENT_QUESTION', 'The game has no current question.');
    return {
      question, cycle_number: session.current_cycle_number, current_position: session.current_position,
      question_expires_at: session.question_expires_at, server_time: now,
    };
  });
}

function submit(value, data, user) {
  return inSession(value, async (session, seats, now, transaction) => {
    requirePlaying(session);
    const seat = active(seats).find((player) => player.user_id === user.user_id);
    if (!seat) throw AppError.forbidden('FORBIDDEN', 'You must be an active player in this game.');
    if (session.current_question_id !== data.question_id) {
      throw AppError.conflict('QUESTION_NOT_CURRENT', 'Answer the current question.');
    }

    const occurrence = await occurrenceFor(session, transaction);
    if (!occurrence || !session.question_started_at) {
      throw AppError.conflict('NO_CURRENT_QUESTION', 'The current question clock was not started.');
    }
    const key = { player_id: seat.player_id, occurrence_id: occurrence.occurrence_id };
    if (await Answer.count({ where: key, transaction })) {
      throw AppError.conflict('ANSWER_ALREADY_SUBMITTED', 'This question already has your answer.');
    }
    const choice = await Choice.findOne({ where: { question_id: data.question_id, choice_id: data.choice_id }, transaction });
    if (!choice) throw AppError.badRequest('INVALID_CHOICE', 'That choice does not belong to this question.');

    const question = await Question.findByPk(data.question_id, { transaction });
    const elapsed = Math.max(0, now - session.question_started_at);
    const correct = choice.choice_index === question.correct_index;
    const points = pointsFor(question, correct, elapsed);
    const answer = await Answer.create({
      ...key, choice_id: choice.choice_id, answer_status: correct ? 'CORRECT' : 'INCORRECT',
      elapsed_ms: elapsed, submitted_at: now,
    }, { transaction });
    if (points) await seat.increment('score', { by: points, transaction });
    return { ...answer.toJSON(), question_id: data.question_id, points };
  });
}

function passBomb(value, targetId, user) {
  return inSession(value, async (session, seats, now, transaction) => {
    requirePlaying(session);
    const holder = active(seats).find((seat) => seat.player_id === session.bomb_holder_player_id);
    if (holder?.user_id !== user.user_id) throw AppError.forbidden('FORBIDDEN', 'Only the current holder can pass.');
    const target = active(seats).find((seat) => seat.player_id === targetId && seat.player_id !== holder.player_id);
    if (!target) throw AppError.badRequest('INVALID_BOMB_TARGET', 'Choose another active player.');
    const occurrence = await occurrenceFor(session, transaction);
    if (!occurrence || !await Answer.count({
      where: { occurrence_id: occurrence.occurrence_id, player_id: holder.player_id, answer_status: 'CORRECT' },
      transaction,
    })) throw AppError.conflict('BOMB_PASS_LOCKED', 'Answer the current question correctly before passing.');
    await session.update({
      bomb_holder_player_id: targetId,
      bomb_expires_at: new Date(+now + session.bomb_time_limit_seconds * 1000),
    }, { transaction });
    return session;
  });
}

function leaderboard(value, limit) {
  return inSession(value, async (session, seats, now, transaction) => {
    const counts = await countsFor(session, transaction);
    const sorted = [...seats].sort(byScore);
    let rank = 0;
    const standings = sorted.map((seat, i) => {
      if (i === 0 || seat.score !== sorted[i - 1].score) rank = i + 1;
      const { player_id, nickname, score, player_status, final_rank } = seat;
      return { rank, player_id, nickname, score, player_status, final_rank, penalty_count: counts.get(player_id) ?? 0 };
    });
    if (session.status === 'ended') {
      standings.sort((a, b) => (a.final_rank ?? Infinity) - (b.final_rank ?? Infinity));
    }
    return standings.slice(0, limit);
  });
}

async function getResults(value, user) {
  return inSession(value, (session, seats) => {
    hostOnly(session, user);
    if (session.status !== 'ended') throw AppError.conflict('GAME_NOT_ENDED', 'Results are available after the game ends.');
    const { session_id, join_code, ended_at, winner_player_id, session_end_reason } = session;
    const players = [...seats].sort((a, b) => a.final_rank - b.final_rank).map((seat) => {
      const { player_id, nickname, score, player_status, final_rank } = seat;
      return { player_id, nickname, score, player_status, final_rank };
    });
    return { session_id, join_code, ended_at, winner_player_id, session_end_reason, players };
  });
}

module.exports = { getResults, pointsFor, inSession, change, current, submit, passBomb, leaderboard, finish };
