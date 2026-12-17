const { matchedData } = require('express-validator');
const sets = require('../services/question-set.service');
const transfer = require('../services/question-transfer.service');
const bank = require('../services/question-bank.service');

function requestId(req) {
  return Number(req.params.id);
}

async function list(req, res) {
  return res.json(await sets.list(req.user, matchedData(req)));
}

async function getOne(req, res) {
  return res.json(await sets.getOne(requestId(req), req.user, req.query.include === 'questions'));
}

async function create(req, res) {
  return res.status(201).json(await sets.create(matchedData(req), req.user));
}

async function update(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  return res.json(await sets.update(requestId(req), data, req.user));
}

async function remove(req, res) {
  await sets.remove(requestId(req), req.user);
  return res.status(204).end();
}

async function cover(req, res) {
  return res.json(await sets.uploadCover(requestId(req), req.file, req.user));
}

async function listQuestions(req, res) {
  return res.json({ questions: await bank.list(requestId(req), req.user) });
}

async function storeQuestion(req, res) {
  const questionId = Number(req.params.questionId) || null;
  const data = matchedData(req, { locations: ['body'] });
  const question = await bank.store(requestId(req), questionId, data, req.user);
  return res.status(questionId ? 200 : 201).json({ question });
}

async function removeQuestion(req, res) {
  await bank.remove(requestId(req), Number(req.params.questionId), req.user);
  return res.status(204).end();
}

async function exportSet(req, res) {
  return res.json(await transfer.exportSet(requestId(req), req.user));
}

async function importSet(req, res) {
  return res.status(201).json(await transfer.saveImportedSet(req.body, req.user));
}

async function copy(req, res) {
  return res.status(201).json(await transfer.copySet(requestId(req), req.user));
}

module.exports = { exportSet, importSet, copy, list, getOne, create, update, remove, cover, listQuestions, storeQuestion, removeQuestion };
