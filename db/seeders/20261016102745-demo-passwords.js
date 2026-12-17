'use strict';

const bcrypt = require('bcryptjs');

const demoPassword = 'GopelaLocalDemo2026';
const demoIds = [
  '2099-0001', '2099-0002', '2099-1001', '2099-1002', '2099-1003',
  '2099-1004', '2099-1005', '2099-1009', '2099-1010', '2099-1011', '2099-2001',
];

// This deterministic salt is only for the public local demo fixture.
// It lets undo remove only hashes installed by this seeder.
const demoSalt = '$2b$10$zXUj6eEErFoDL6DQ7IFGwO';

module.exports = {
  async up(queryInterface, Sequelize) {
    if (process.env.NODE_ENV === 'production') return;

    await queryInterface.bulkUpdate('users', {
      password_hash: await bcrypt.hash(demoPassword, demoSalt),
    }, {
      school_id: { [Sequelize.Op.in]: demoIds },
      email: { [Sequelize.Op.like]: '%@bombpass.test' },
      password_hash: null,
    });
  },

  async down(queryInterface, Sequelize) {
    if (process.env.NODE_ENV === 'production') return;

    await queryInterface.bulkUpdate('users', { password_hash: null }, {
      school_id: { [Sequelize.Op.in]: demoIds },
      email: { [Sequelize.Op.like]: '%@bombpass.test' },
      password_hash: await bcrypt.hash(demoPassword, demoSalt),
    });
  },
};
