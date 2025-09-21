module.exports = {
  apps: [
    {
      name: 'powertrading-backend',
      cwd: './backend',
      script: './start.sh',
      interpreter: '/bin/bash',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'development',
        API_PORT: 8000
      },
      log_file: './logs/backend.log',
      out_file: './logs/backend-out.log',
      error_file: './logs/backend-error.log'
    },
    {
      name: 'powertrading-frontend',
      cwd: './frontend',
      script: './start.sh',
      interpreter: '/bin/bash',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'development',
        REACT_APP_PORT: 3000
      },
      log_file: './logs/frontend.log',
      out_file: './logs/frontend-out.log',
      error_file: './logs/frontend-error.log'
    }
  ]
};