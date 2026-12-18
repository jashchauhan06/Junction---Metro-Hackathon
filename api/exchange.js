import { hostedHandler } from '../server/hostedExchange.js';
export default function handler(req, res) {
  return hostedHandler('exchange', req, res);
}
