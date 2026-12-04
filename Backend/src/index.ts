import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import logger from './config/logger.js';

const port = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'test') {
  if (process.env.MOCK_DATA !== 'true') {
    connectDB();
  }
  app.listen(port, () => {
    logger.info(`Server is running on port ${port}`);
  });
}

export default app;
