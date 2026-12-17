const { matchedData } = require('express-validator');
const auth = require('../services/auth.service');

async function register(req, res) {
  const user = await auth.register(matchedData(req));
  return res.status(201).json({ user });
}

async function login(req, res) {
  return res.json(await auth.login(matchedData(req)));
}

function me(req, res) {
  return res.json({ user: auth.toJson(req.user) });
}

module.exports = { register, login, me };
