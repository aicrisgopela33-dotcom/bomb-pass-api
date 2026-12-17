module.exports = (sequelize, DataTypes) => {
  const GameSession = sequelize.define(
    'GameSession',
    {
      session_id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      host_user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      question_set_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      join_code: {
        type: DataTypes.CHAR(6),
        allowNull: false,
      },
      status: {
        type: DataTypes.STRING(12),
        allowNull: false,
        defaultValue: 'waiting',
      },
      duration_limit_minutes: {
        type: DataTypes.SMALLINT,
        allowNull: false,
        defaultValue: 10,
      },
      bomb_time_limit_seconds: {
        type: DataTypes.SMALLINT,
        allowNull: false,
        defaultValue: 30,
      },
      session_end_reason: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      bomb_holder_player_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      bomb_expires_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      question_started_at: DataTypes.DATE,
      current_position: DataTypes.INTEGER,
      question_order: DataTypes.JSONB,
      current_question_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      current_cycle_number: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      question_expires_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      winner_player_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      started_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      ended_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: 'game_sessions',
      timestamps: false,
    }
  );

  return GameSession;
};
