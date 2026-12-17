module.exports = (sequelize, types) => {
  const { INTEGER, STRING, DATE } = types;
  const key = () => ({ type: INTEGER, primaryKey: true, autoIncrement: true });

  function define(name, tableName, fields) {
    return sequelize.define(name, fields, { tableName, timestamps: false });
  }

  const Occurrence = define('Occurrence', 'session_question_history', {
    occurrence_id: key(),
    session_id: INTEGER,
    cycle_number: INTEGER,
    question_id: INTEGER,
    displayed_at: DATE,
  });
  const Answer = define('Answer', 'answers', {
    answer_id: key(),
    player_id: INTEGER,
    occurrence_id: INTEGER,
    choice_id: INTEGER,
    answer_status: STRING,
    elapsed_ms: INTEGER,
    submitted_at: DATE,
  });
  const Penalty = define('Penalty', 'penalties', {
    penalty_id: key(),
    player_id: INTEGER,
    reason: STRING,
    created_at: DATE,
  });

  return { Occurrence, Answer, Penalty };
};
