import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import {
  responseEnvelopeMiddleware,
  notFoundHandler,
  errorHandler,
} from './middleware/responseEnvelope.js';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import employeesRouter from './routes/employees.js';
import schedulesRouter from './routes/schedules.js';
import contractsRouter from './routes/contracts.js';
import attendanceRouter from './routes/attendance.js';
import timeOffRouter from './routes/timeOff.js';
import salaryStructuresRouter from './routes/salaryStructures.js';
import salaryRulesRouter from './routes/salaryRules.js';
import payrunsRouter from './routes/payruns.js';
import payslipsRouter from './routes/payslips.js';
import dashboardRouter from './routes/dashboard.js';
import usersRouter from './routes/users.js';

const app = express();

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Standard response helpers attached first
app.use(responseEnvelopeMiddleware);

// Security and body parsers
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Root info and favicon
app.get('/', (req, res) =>
  res.success({
    status: 'OK',
    service: 'PeoplePay360 Backend',
    health: '/api/health',
  })
);
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Mount health and API routes
app.use('/api', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/employees', employeesRouter);
app.use('/api/schedules', schedulesRouter);
app.use('/api/contracts', contractsRouter);
app.use('/api/attendance', attendanceRouter);
app.use('/api/time-off', timeOffRouter);
app.use('/api/salary-structures', salaryStructuresRouter);
app.use('/api/salary-rules', salaryRulesRouter);
app.use('/api/payruns', payrunsRouter);
app.use('/api/payslips', payslipsRouter);
app.use('/api/dashboard', dashboardRouter);

// Fallbacks and error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

