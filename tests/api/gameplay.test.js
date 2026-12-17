const { client, base, login, expectError, sequelize } = require('../setup/helpers');
const env = require('../../src/config/env');

let owner;
let set;
let url;
let code;
let tokens;
let playerIds;
let first;
const since = new Date().toISOString();
const session = (body) => client.patch(url).set('Authorization', owner).send(body);

beforeAll(async () => {
  const admin = await login('2099-0002');
  const register = await client.post(base + '/auth/register').send({
    school_id: '2098-9002', full_name: 'Host Runner', email: 'week14.runner@example.test', password: 'RunnerLogin2026',
  }).expect(201);
  const id = register.body.user.user_id;
  await client.patch(base + '/users/' + id + '/role').set('Authorization', admin.token).send({ role: 'HOST' }).expect(200);
  owner = (await login('2098-9002', 'RunnerLogin2026')).token;
  const create = await client.post(base + '/question-sets').set('Authorization', owner).send({ title: 'Gameplay Test Set' }).expect(201);
  set = create.body.question_set_id;
  for (const text of ['First prompt', 'Second prompt']) {
    await client.post(base + '/question-sets/' + set + '/questions').set('Authorization', owner).send({
      text, choices: ['Correct', 'Incorrect'], correct_index: 0, time_limit_seconds: 30,
    }).expect(201);
  }
  const game = await client.post(base + '/sessions').set('Authorization', owner).send({ question_set_id: set }).expect(201);
  code = game.body.join_code;
  url = base + '/sessions/' + code;
  tokens = (await Promise.all(['2099-1001', '2099-1002', '2099-1003'].map((school) => login(school)))).map((login) => login.token);
});
afterAll(() => sequelize.close());

test('lists sessions and requires three seats before starting', async () => {
  await client.get(base + '/sessions?limit=2').expect(200);
  expectError(await client.get(base + '/sessions/2147483647').expect(404), 'SESSION_NOT_FOUND');
  expectError(await session({ status: 'playing' }).expect(409), 'NOT_ENOUGH_PLAYERS');
  expectError(await client.post(url + '/players').send({ nickname: 'Anonymous' }).expect(401), 'AUTH_REQUIRED');
  playerIds = [];
  for (const [index, token] of tokens.entries()) {
    const join = await client.post(url + '/players').set('Authorization', token).send({ nickname: 'Tester ' + index }).expect(201);
    playerIds.push(join.body.player_id);
  }
  const rejoin = await client.post(url + '/players').set('Authorization', tokens[0]).send({}).expect(200);
  expect(rejoin.body.player_id).toBe(playerIds[0]);
  const explicitRejoin = await client.post(url + '/rejoin').set('Authorization', tokens[0]).expect(200);
  expect(explicitRejoin.body.player_id).toBe(playerIds[0]);
  const roster = await client.get(url + '/players').expect(200);
  expect(roster.body).toHaveLength(3);
  expect(roster.body[0]).not.toHaveProperty('user_id');
  await session({ status: 'playing' }).expect(200);
});

test('scores on the server and admits only one answer even when requests race', async () => {
  const question = await client.get(url + '/questions/current').expect(200);
  first = question.body.question;
  expect(first).not.toHaveProperty('correct_index');
  const submit = () => client.post(url + '/answers').set('Authorization', tokens[0]).send({
    question_id: first.question_id, choice_id: first.choices[0].choice_id,
  });
  const results = await Promise.all([submit(), submit()]);
  expect(results.map((res) => res.statusCode).sort()).toEqual([201, 409]);
  expect(results.find((res) => res.statusCode === 201).body.answer.points).toBe(10);
  expectError(results.find((res) => res.statusCode === 409), 'ANSWER_ALREADY_SUBMITTED');
  expectError(await client.post(url + '/answers').set('Authorization', owner).send({
    question_id: first.question_id, choice_id: first.choices[0].choice_id,
  }).expect(403), 'FORBIDDEN');
});

test('passes only after a correct answer, freezes used sets, and advances sequentially', async () => {
  const pass = (token, target) => client.post(url + '/bomb-passes').set('Authorization', token).send({ target_player_id: target });
  expectError(await pass(tokens[1], playerIds[0]).expect(403), 'FORBIDDEN');
  expectError(await pass(tokens[0], playerIds[0]).expect(400), 'INVALID_BOMB_TARGET');
  const updated = await pass(tokens[0], playerIds[1]).expect(200);
  expect(updated.body.bomb_holder_player_id).toBe(playerIds[1]);
  expectError(await client.patch(base + '/question-sets/' + set).set('Authorization', owner).send({ title: 'Changed' }).expect(409), 'QUESTION_SET_FROZEN');
  expectError(await session({ current_position: 3 }).expect(409), 'NOT_NEXT_QUESTION');
  await session({ current_position: 2 }).expect(200);
  expectError(await session({ current_position: 3 }).expect(409), 'NO_MORE_QUESTIONS');
});

test('persists answer timeouts without immediately eliminating the bomb holder', async () => {
  const current = (await client.get(url + '/question').expect(200)).body.question;
  await sequelize.query("UPDATE game_sessions SET question_expires_at = NOW() - interval '1 second' WHERE join_code = :code", {
    replacements: { code },
  });
  const late = await client.post(url + '/answers').set('Authorization', tokens[2]).send({
    question_id: current.question_id, choice_id: current.choices[0].choice_id,
  }).expect(409);
  expectError(late, 'ANSWER_ALREADY_SUBMITTED');
  const [rows] = await sequelize.query(
    'SELECT answer_status FROM answers JOIN session_question_history USING (occurrence_id) JOIN game_sessions USING (session_id) WHERE join_code = :code AND session_question_history.question_id = :id',
    { replacements: { code, id: current.question_id } },
  );
  expect(rows.map((row) => row.answer_status)).toEqual(['TIMEOUT', 'TIMEOUT', 'TIMEOUT']);
  const roster = (await client.get(url + '/players').expect(200)).body;
  expect(roster.every((player) => player.player_status === 'ACTIVE')).toBe(true);
});

test('expires the bomb separately and saves unique final ranks and Hub results', async () => {
  await sequelize.query("UPDATE game_sessions SET bomb_expires_at = NOW() - interval '1 second' WHERE join_code = :code", {
    replacements: { code },
  });
  const board = (await client.get(url + '/leaderboard').expect(200)).body.leaderboard;
  expect(board.find((seat) => seat.player_id === playerIds[1])).toMatchObject({ penalty_count: 1, player_status: 'ACTIVE' });
  await session({ status: 'ended' }).expect(200);
  expectError(await client.get(url + '/results').set('Authorization', tokens[0]).expect(403), 'FORBIDDEN');
  const results = await client.get(url + '/results').set('Authorization', owner).expect(200);
  expect(results.body.players.map(({ final_rank }) => final_rank)).toEqual([1, 2, 3]);
  const final = (await client.get(url + '/leaderboard').expect(200)).body.leaderboard;
  expect(final.map(({ final_rank }) => final_rank)).toEqual([1, 2, 3]);
  const hub = await client.get(base + '/results').query({ since }).set('X-Hub-Key', env.hubApiKey).expect(200);
  expect(hub.body.results.find((game) => game.session_code === code).players.every(({ completed }) => completed)).toBe(true);
});

test('duration cap breaks a score tie by penalties and then join order', async () => {
  const created = await client.post(base + '/sessions').set('Authorization', owner).send({
    question_set_id: set, duration_limit_minutes: 5,
  }).expect(201);
  const game = base + '/sessions/' + created.body.join_code;
  const ids = [];
  for (const [index, token] of tokens.entries()) {
    const joined = await client.post(game + '/players').set('Authorization', token).send({ nickname: 'Cap player ' + index }).expect(201);
    ids.push(joined.body.player_id);
  }
  await client.patch(game).set('Authorization', owner).send({ status: 'playing' }).expect(200);
  await sequelize.query('INSERT INTO penalties (player_id) VALUES (:id)', { replacements: { id: ids[0] } });
  await sequelize.query("UPDATE game_sessions SET started_at = NOW() - interval '6 minutes' WHERE session_id = :id", {
    replacements: { id: created.body.session_id },
  });
  const ended = await client.get(game).expect(200);
  expect(ended.body).toMatchObject({ status: 'ended', session_end_reason: 'duration_limit', winner_player_id: ids[1] });
});
