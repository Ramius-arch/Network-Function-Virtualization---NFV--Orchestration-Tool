import winston from 'winston';

const transports: winston.transport[] = [new winston.transports.Console()];
if (process.env.NODE_ENV !== 'test') {
  transports.push(new winston.transports.File({ filename: 'combined.log' }));
}

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports,
});

export default logger;
