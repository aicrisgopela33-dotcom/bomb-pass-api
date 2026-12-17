jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn() },
  DataTypes: {},
  Question: { findByPk: jest.fn() },
  Choice: { findOne: jest.fn() },
}));
jest.mock('../../src/repositories/session.repository', () => ({
  GameSession: { findByPk: jest.fn(), findAll: jest.fn() },
}));
jest.mock('../../src/repositories/player.repository', () => ({
  Player: { findAll: jest.fn() },
}));
jest.mock('../../src/models/game-events', () => jest.fn(() => ({
  Occurrence: { findOne: jest.fn() },
  Answer: { create: jest.fn(), count: jest.fn(), bulkCreate: jest.fn() },
  Penalty: { create: jest.fn(), count: jest.fn() },
})));

const { sequelize, Question, Choice } = require('../../src/models');
const { GameSession } = require('../../src/repositories/session.repository');
const { Player } = require('../../src/repositories/player.repository');
const gameEventsFactory = require('../../src/models/game-events');
const gameplay = require('../../src/services/gameplay.service');

const { Occurrence, Answer, Penalty } = gameEventsFactory.mock.results[0].value;

beforeEach(() => {
  jest.clearAllMocks();
});

test('an inactive or unseated caller gets 403 without writing an answer or changing gameplay state', async () => {
  const transaction = { LOCK: { UPDATE: 'UPDATE' } };
  const session = {
    session_id: 1,
    host_user_id: 10,
    question_set_id: 5,
    status: 'playing',
    current_question_id: 7,
    current_position: 1,
    current_cycle_number: 1,
    question_started_at: new Date(),
    question_expires_at: new Date(Date.now() + 60_000),
    started_at: new Date(),
    duration_limit_minutes: 10,
    bomb_holder_player_id: 22,
    bomb_expires_at: new Date(Date.now() + 60_000),
    bomb_time_limit_seconds: 60,
    update: jest.fn(),
  };
  const inactiveSeat = {
    player_id: 22,
    user_id: 42,
    player_status: 'JOINED',
    score: 0,
    update: jest.fn(),
    increment: jest.fn(),
  };

  sequelize.transaction.mockImplementation((callback) => callback(transaction));
  GameSession.findByPk.mockResolvedValue(session);
  Player.findAll.mockResolvedValue([inactiveSeat]);

  await expect(gameplay.submit(1, { question_id: 7, choice_id: 11 }, { user_id: 42 }))
    .rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
      message: 'You must be an active player in this game.',
    });

  expect(sequelize.transaction).toHaveBeenCalledTimes(1);
  expect(GameSession.findByPk).toHaveBeenCalledTimes(1);
  expect(Player.findAll).toHaveBeenCalledTimes(1);
  expect(Answer.create).not.toHaveBeenCalled();
  expect(Answer.count).not.toHaveBeenCalled();
  expect(Answer.bulkCreate).not.toHaveBeenCalled();
  expect(Occurrence.findOne).not.toHaveBeenCalled();
  expect(Choice.findOne).not.toHaveBeenCalled();
  expect(Question.findByPk).not.toHaveBeenCalled();
  expect(Penalty.create).not.toHaveBeenCalled();
  expect(inactiveSeat.increment).not.toHaveBeenCalled();
  expect(inactiveSeat.update).not.toHaveBeenCalled();
  expect(session.update).not.toHaveBeenCalled();
});

test('an unseated caller gets 403 without writing an answer or changing another seat score', async () => {
  const transaction = { LOCK: { UPDATE: 'UPDATE' } };
  const session = {
    session_id: 1,
    host_user_id: 10,
    question_set_id: 5,
    status: 'playing',
    current_question_id: 7,
    current_position: 1,
    current_cycle_number: 1,
    question_started_at: new Date(),
    question_expires_at: new Date(Date.now() + 60_000),
    started_at: new Date(),
    duration_limit_minutes: 10,
    bomb_holder_player_id: 22,
    bomb_expires_at: new Date(Date.now() + 60_000),
    bomb_time_limit_seconds: 60,
    update: jest.fn(),
  };
  const otherSeat = {
    player_id: 22,
    user_id: 77,
    player_status: 'ACTIVE',
    score: 0,
    update: jest.fn(),
    increment: jest.fn(),
  };

  sequelize.transaction.mockImplementation((callback) => callback(transaction));
  GameSession.findByPk.mockResolvedValue(session);
  Player.findAll.mockResolvedValue([otherSeat]);

  await expect(gameplay.submit(1, { question_id: 7, choice_id: 11 }, { user_id: 42 }))
    .rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
      message: 'You must be an active player in this game.',
    });

  expect(Answer.create).not.toHaveBeenCalled();
  expect(Answer.count).not.toHaveBeenCalled();
  expect(Answer.bulkCreate).not.toHaveBeenCalled();
  expect(Occurrence.findOne).not.toHaveBeenCalled();
  expect(Choice.findOne).not.toHaveBeenCalled();
  expect(Question.findByPk).not.toHaveBeenCalled();
  expect(Penalty.create).not.toHaveBeenCalled();
  expect(otherSeat.increment).not.toHaveBeenCalled();
  expect(otherSeat.update).not.toHaveBeenCalled();
  expect(session.update).not.toHaveBeenCalled();
});
