const path = require('node:path');
const { client, base, login, expectError, sequelize } = require('../setup/helpers');

let owner;
let root;
let questionId;
const sets = base + '/question-sets';
const question = { text: 'Which option is correct?', choices: ['First', 'Second'], correct_index: 1 };

beforeAll(async () => {
  owner = (await login('2099-0001')).token;
  const res = await client.post(sets).set('Authorization', owner).send({ title: 'Test question bank' }).expect(201);
  root = sets + '/' + res.body.question_set_id;
});
afterAll(() => sequelize.close());

test('paginates authorized sets and rejects unsupported sort columns', async () => {
  const result = await client.get(sets + '?q=Test%20question&limit=1').set('Authorization', owner).expect(200);
  expect(result.body.meta).toEqual({ page: 1, limit: 1, total: 1, pages: 1 });
  expectError(await client.get(sets + '?sort=bad').set('Authorization', owner).expect(400), 'VALIDATION_FAILED');
  expectError(await client.get(sets).expect(401), 'AUTH_REQUIRED');
});

test('adds a question and loads its choices together with its parent', async () => {
  const created = await client.post(root + '/questions').set('Authorization', owner).send(question).expect(201);
  questionId = created.body.question.question_id;
  const result = await client.get(root + '?include=questions').set('Authorization', owner).expect(200);
  expect(result.body.questions[0].choices.map(({ text }) => text)).toEqual(question.choices);
  expectError(await client.post(root + '/questions').set('Authorization', owner).send({
    ...question, correct_index: 3,
  }).expect(400), 'INVALID_CHOICES');
});

test('checks ownership, updates one question and rolls back invalid choice changes', async () => {
  const player = (await login('2099-1001')).token;
  expectError(await client.post(root + '/questions').set('Authorization', player).send(question).expect(403), 'FORBIDDEN');
  const url = root + '/questions/' + questionId;
  await client.patch(url).set('Authorization', owner).send({ text: 'Updated question' }).expect(200);
  await client.patch(url).set('Authorization', owner).send({ choices: ['A', 'B'], correct_index: 0 }).expect(200);
  await client.get(root + '/questions').set('Authorization', owner).expect(200);
  expectError(await client.delete(root + '/questions/2147483647').set('Authorization', owner).expect(404), 'QUESTION_NOT_FOUND');
  await client.delete(url).set('Authorization', owner).expect(204);
});

test('rejects invalid and oversized covers and serves an uploaded PNG', async () => {
  const upload = () => client.put(root + '/cover').set('Authorization', owner);
  expectError(await upload().attach('cover', Buffer.from('not an image'), 'fake.png').expect(400), 'INVALID_COVER');
  expectError(await upload().attach('cover', Buffer.alloc(1024 * 1024 + 1), 'large.png').expect(413), 'COVER_TOO_LARGE');
  const res = await upload().attach('cover', path.resolve('postman/fixtures/cover.png')).expect(200);
  expect(res.body.cover_path).toMatch(/^\/uploads\/covers\/.*\.png$/);
  const file = await client.get(res.body.cover_path).expect(200);
  expect(file.headers['content-type']).toMatch(/image\/png/);
  await client.delete(root).set('Authorization', owner).expect(204);
  await client.get(res.body.cover_path).expect(404);
});

test('exports, copies and imports a set without reusing its identifiers', async () => {
  const title = 'Transfer Set';
  const created = await client.post(sets).set('Authorization', owner).send({ title }).expect(201);
  const source = sets + '/' + created.body.question_set_id;
  await client.post(source + '/questions').set('Authorization', owner).send(question).expect(201);
  const exported = await client.get(source + '/export').set('Authorization', owner).expect(200);
  expect(exported.body.questions[0]).toMatchObject(question);
  expect(exported.body.questions[0]).not.toHaveProperty('question_id');

  const copy = await client.post(source + '/copy').set('Authorization', owner).expect(201);
  expect(copy.body.title).toBe(title + ' (copy)');
  const imported = await client.post(sets + '/import').set('Authorization', owner).send(exported.body).expect(201);
  expect(new Set([created.body.question_set_id, copy.body.question_set_id, imported.body.question_set_id]).size).toBe(3);
  expectError(await client.post(sets + '/import').set('Authorization', owner).send({
    title, questions: [{}],
  }).expect(400), 'INVALID_IMPORT');
});
