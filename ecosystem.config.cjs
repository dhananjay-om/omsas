module.exports = {
  apps: [
    {
      name: 'omsaas-api',
      cwd: '/var/www/html/omsas.iitpl.com/omsaas/apps/api',
      script: 'dist/src/main.js',
      env: {
        NODE_ENV: 'production',
      },
      max_restarts: 10,
      restart_delay: 3000,
    },
    {
      name: 'omsaas-admin',
      cwd: '/var/www/html/omsas.iitpl.com/omsaas/apps/admin',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3001',
      env: {
        NODE_ENV: 'production',
      },
      max_restarts: 10,
      restart_delay: 3000,
    },
    {
      name: 'omsaas-storefront',
      cwd: '/var/www/html/omsas.iitpl.com/omsaas/apps/storefront',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3002',
      env: {
        NODE_ENV: 'production',
      },
      max_restarts: 10,
      restart_delay: 3000,
    },
  ],
};