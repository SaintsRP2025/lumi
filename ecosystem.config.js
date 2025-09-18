// PM2 configuration for production deployment
module.exports = {
  apps: [
    {
      name: 'lumi-bot',
      script: 'apps/bot/dist/index.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
      },
      env_production: {
        NODE_ENV: 'production',
      },
      error_file: './logs/bot-error.log',
      out_file: './logs/bot-out.log',
      log_file: './logs/bot-combined.log',
      time: true,
      restart_delay: 1000,
      max_restarts: 10,
      min_uptime: '10s',
    },
    {
      name: 'lumi-web',
      script: 'apps/web/dist/index.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        WEB_PORT: 3000,
      },
      env_production: {
        NODE_ENV: 'production',
        WEB_PORT: 3000,
      },
      error_file: './logs/web-error.log',
      out_file: './logs/web-out.log',
      log_file: './logs/web-combined.log',
      time: true,
      restart_delay: 1000,
      max_restarts: 10,
      min_uptime: '10s',
    },
    {
      name: 'lumi-worker',
      script: 'apps/worker/dist/index.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        WORKER_CONCURRENCY: 5,
      },
      env_production: {
        NODE_ENV: 'production',
        WORKER_CONCURRENCY: 5,
      },
      error_file: './logs/worker-error.log',
      out_file: './logs/worker-out.log',
      log_file: './logs/worker-combined.log',
      time: true,
      restart_delay: 1000,
      max_restarts: 10,
      min_uptime: '10s',
    },
  ],
};
