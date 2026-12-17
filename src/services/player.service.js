const AppError = require('../errors/app-error');
const { User } = require('../models');
const gameplay = require('./gameplay.service');
const players = require('../repositories/player.repository');

const MAX_PLAYERS = 15;

async function findOrFail(playerId) {
  const player = await players.findById(playerId);
  if (!player) throw AppError.notFound('PLAYER_NOT_FOUND', 'The player does not exist.');
  return player;
}

function listBySession(value) {
  return gameplay.inSession(value, (session, seats) => seats);
}

function joinOrRejoin(value, data, user, preferCode) {
  return gameplay.inSession(value, async (session, seats, now, transaction) => {
    if (session.status === 'ended') throw AppError.conflict('SESSION_ENDED', 'This session ended.');
    await User.findByPk(user.user_id, { transaction, lock: transaction.LOCK.UPDATE });
    const existing = seats.find((seat) => seat.user_id === user.user_id);
    if (existing?.player_status === 'FORFEITED') {
      throw AppError.conflict('PLAYER_FORFEITED', 'A forfeited seat cannot rejoin.');
    }

    const other = await players.findActiveMembershipForUser(user.user_id, session.session_id, transaction);
    if (other) throw AppError.conflict('ALREADY_IN_ANOTHER_GAME', 'You are connected in another active session.');
    if (existing) {
      await existing.update({ connection_status: 'CONNECTED', disconnected_at: null, last_seen_at: now }, { transaction });
      return { player: existing, created: false };
    }
    if (session.status !== 'waiting') {
      throw AppError.conflict('GAME_ALREADY_STARTED', 'New players may join only while the session is waiting.');
    }
    if (seats.length >= MAX_PLAYERS) throw AppError.conflict('SESSION_FULL', 'This session has no seats left.');
    if (!data.nickname) throw AppError.badRequest('VALIDATION_FAILED', 'A nickname is required for the first join.');
    const player = await players.Player.create({
      session_id: session.session_id, user_id: user.user_id, nickname: data.nickname, score: 0,
      player_status: 'JOINED', connection_status: 'CONNECTED', joined_at: now, last_seen_at: now,
    }, { transaction });
    return { player, created: true };
  }, { preferCode });
}

async function updateStatus(playerId, data, user, sessionCode) {
  const value = sessionCode ?? (await findOrFail(playerId)).session_id;
  return gameplay.inSession(value, async (session, seats, now, transaction) => {
    const seat = seats.find((player) => player.player_id === playerId);
    if (!seat) throw AppError.notFound('PLAYER_NOT_FOUND', 'That seat does not belong to the session.');
    if (seat.user_id !== user.user_id) throw AppError.forbidden('FORBIDDEN', 'Only the account that joined may update this seat.');
    if (session.status === 'ended') throw AppError.conflict('SESSION_ENDED', 'This session ended.');
    if (!data.connection_status && data.player_status !== 'FORFEITED') {
      throw AppError.badRequest('INVALID_PLAYER_CHANGE', 'Only connection changes and forfeiting are supported.');
    }

    const leaving = data.player_status === 'FORFEITED';
    const disconnected = leaving || data.connection_status === 'DISCONNECTED';
    await seat.update({
      last_seen_at: now,
      connection_status: disconnected ? 'DISCONNECTED' : 'CONNECTED',
      disconnected_at: disconnected ? now : null,
      ...(leaving ? { player_status: 'FORFEITED', forfeited_at: now } : {}),
    }, { transaction });

    if (leaving && session.status === 'playing') {
      const remaining = seats.filter((player) => player.player_status === 'ACTIVE');
      if (remaining.length <= 1) await gameplay.finish(session, seats, 'last_player', now, transaction);
      else if (session.bomb_holder_player_id === seat.player_id) {
        await session.update({ bomb_holder_player_id: remaining[0].player_id }, { transaction });
      }
    }
    return seat;
  }, { preferCode: sessionCode !== undefined });
}

async function leave(playerId, user) {
  const seat = await findOrFail(playerId);
  if (seat.player_status === 'JOINED') return updateStatus(playerId, { player_status: 'FORFEITED' }, user);
  return updateStatus(playerId, { connection_status: 'DISCONNECTED' }, user);
}

function forfeit(code, playerId, user) {
  return updateStatus(playerId, { player_status: 'FORFEITED' }, user, code);
}

module.exports = { listBySession, joinOrRejoin, updateStatus, leave, forfeit };
