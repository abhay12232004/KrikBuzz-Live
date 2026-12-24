import { answerMatchQuestion } from '../services/ai/ask.js';

export async function askMatch(req, res) {
  const { question } = req.validatedBody;
  const answer = await answerMatchQuestion(req.match, question);
  return res.status(200).json({ answer });
}
