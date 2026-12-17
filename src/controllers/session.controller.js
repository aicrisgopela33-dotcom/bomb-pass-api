const { matchedData } = require('express-validator');
const gameplay = require('../services/gameplay.service');
const sessionService = require('../services/session.service');

function toJson(session) {
  return {
    session_id: session.session_id,
    host_user_id: session.host_user_id,
    question_set_id: session.question_set_id,
    join_code: session.join_code,
    status: session.status,
    duration_limit_minutes: session.duration_limit_minutes,
    bomb_time_limit_seconds: session.bomb_time_limit_seconds,
    session_end_reason: session.session_end_reason,
    bomb_holder_player_id: session.bomb_holder_player_id,
    bomb_expires_at: session.bomb_expires_at,
    question_started_at: session.question_started_at,
    current_position: session.current_position,
    current_question_id: session.current_question_id,
    current_cycle_number: session.current_cycle_number,
    question_expires_at: session.question_expires_at,
    winner_player_id: session.winner_player_id,
    created_at: session.created_at,
    started_at: session.started_at,
    ended_at: session.ended_at,
  };
}

async function create(req, res, next) {
  try {
    const data = matchedData(req, { locations: ['body'] });
    const session = await sessionService.create(data, req.user);
    return res.status(201).json(toJson(session));
  } catch (err) {
    return next(err);
  }
}

async function list(req, res, next) {
  try {
    const query = matchedData(req, { locations: ['query'] });
    const { rows, count } = await sessionService.list(query);
    return res.status(200).json({
      items: rows.map(toJson),
      total: count,
      limit: query.limit ?? 20,
      offset: query.offset ?? 0,
    });
  } catch (err) {
    return next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const { id } = matchedData(req, { locations: ['params'] });
    const session = await sessionService.getOne(Number(id));
    return res.status(200).json(toJson(session));
  } catch (err) {
    return next(err);
  }
}

async function start(req, res) {
  return res.json(toJson(await gameplay.change(req.params.id, { status: 'playing' }, req.user, false)));
}

async function end(req, res) {
  return res.json(toJson(await gameplay.change(req.params.id, { status: 'ended' }, req.user, false)));
}

async function change(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  return res.json(toJson(await gameplay.change(req.params.id, data, req.user)));
}

async function current(req, res) {
  return res.json(await gameplay.current(req.params.id));
}

async function submit(req, res) {
  return res.status(201).json({
    answer: await gameplay.submit(req.params.id, matchedData(req, { locations: ['body'] }), req.user),
  });
}

async function passBomb(req, res) {
  const { target_player_id } = matchedData(req, { locations: ['body'] });
  return res.json(toJson(await gameplay.passBomb(req.params.id, target_player_id, req.user)));
}

async function leaderboard(req, res) {
  const { limit = 10 } = matchedData(req, { locations: ['query'] });
  return res.json({ leaderboard: await gameplay.leaderboard(req.params.id, limit) });
}

async function results(req, res) {
  return res.json(await gameplay.getResults(req.params.id, req.user));
}

module.exports = { results, create, list, getOne, start, end, change, current, submit, passBomb, leaderboard };
