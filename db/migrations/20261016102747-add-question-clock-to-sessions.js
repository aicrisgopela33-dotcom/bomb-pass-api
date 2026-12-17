module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('game_sessions', 'question_started_at', { type: Sequelize.DATE, allowNull: true });
    await queryInterface.addColumn('game_sessions', 'current_position', { type: Sequelize.INTEGER, allowNull: true });
    await queryInterface.addColumn('game_sessions', 'question_order', { type: Sequelize.JSONB, allowNull: true });
  },
  async down(queryInterface) {
    for (const column of ['question_order', 'current_position', 'question_started_at']) {
      await queryInterface.removeColumn('game_sessions', column);
    }
  },
};
