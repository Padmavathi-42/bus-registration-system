import User from './User.js';
import Route from './Route.js';
import Ticket from './Ticket.js';
import Query from './Query.js';
import { getDB } from '../config/db.js';

const db = getDB();

export {
  User,
  Route,
  Ticket,
  Query,
  db
};
