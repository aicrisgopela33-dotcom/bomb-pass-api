const { pointsFor } = require('../../src/services/gameplay.service');
const { validateChoices } = require('../../src/services/question-bank.service');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test.each([
  [true, 0, 10],
  [true, 7500, 10],
  [true, 15000, 10],
  [true, 15001, 0],
  [false, 100, 0],
])('scores correct=%s at %d ms as %d points', (correct, elapsed, expected) => {
  expect(pointsFor({ time_limit_seconds: 15 }, correct, elapsed)).toBe(expected);
});

test('only a provided choice can be the right answer', () => {
  expect(() => validateChoices('multiple_choice', ['A', 'B'], 2)).toThrow('exactly one');
  expect(() => validateChoices('true_false', ['A', 'B', 'C'], 1)).toThrow('exactly one');
  expect(() => validateChoices('true_false', ['A', 'B'], 1)).not.toThrow();
});
