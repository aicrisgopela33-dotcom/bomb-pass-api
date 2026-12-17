const { matchedData } = require('express-validator');
const playerService = require('../services/player.service');

function toJson(player) {
  return {
    player_id: player.player_id,
    session_id: player.session_id,
    user_id: player.user_id,
    nickname: player.nickname,
    score: player.score,
    player_status: player.player_status,
    connection_status: player.connection_status,
    joined_at: player.joined_at,
    last_seen_at: player.last_seen_at,
    disconnected_at: player.disconnected_at,
    eliminated_at: player.eliminated_at,
    forfeited_at: player.forfeited_at,
    finished_at: player.finished_at,
    final_rank: player.final_rank,
  };
}

async function listBySession(req, res, next) {
  try {
    const { id } = req.params;
    const players = await playerService.listBySession(Number(id));
    return res.status(200).json(players.map(({ player_id, nickname, score, player_status, connection_status, final_rank }) => ({
      player_id, nickname, score, player_status, connection_status, final_rank,
    })));
  } catch (err) {
    return next(err);
  }
}

async function joinOrRejoin(req, res, next) {
  try {
    const { id } = req.params;
    const data = matchedData(req, { locations: ['body'] });
    const useCode = !req.path.endsWith('/join');
    const { player, created } = await playerService.joinOrRejoin(
      Number(id),
      data,
      req.user,
      useCode
    );
    return res.status(useCode && created ? 201 : 200).json(toJson(player));
  } catch (err) {
    return next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const { playerId } = matchedData(req, { locations: ['params'] });
    const data = matchedData(req, { locations: ['body'] });
    const player = await playerService.updateStatus(
      Number(playerId),
      data,
      req.user
    );
    return res.status(200).json(toJson(player));
  } catch (err) {
    return next(err);
  }
}

async function leave(req, res, next) {
  try {
    const { playerId } = matchedData(req, { locations: ['params'] });
    const player = await playerService.leave(Number(playerId), req.user);
    return res.status(200).json(toJson(player));
  } catch (err) {
    return next(err);
  }
}

async function rejoin(req, res) {
  const player = await playerService.joinOrRejoin(req.params.id, {}, req.user, true);
  return res.json(toJson(player.player));
}

async function forfeit(req, res) {
  const player = await playerService.forfeit(req.params.id, Number(req.params.playerId), req.user);
  return res.json(toJson(player));
}

module.exports = {
  rejoin,
  forfeit,
  listBySession,
  joinOrRejoin,
  updateStatus,
  leave,
};
