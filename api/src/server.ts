import express from 'express';

const app = express();
app.disable('x-powered-by');
app.get('/api/health', (_request, response) => {
  response.status(200).json({ status: 'ok' });
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => process.stdout.write(`KidNess API listening on port ${port}\n`));
