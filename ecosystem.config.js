module.exports = {
  apps: [
    {
      name: "kinzocare",
      script: "node_modules/.bin/next",
      args: "dev -p 3000",
      cwd: "/Users/avinashb/kinzocare",
      env: {
        NODE_ENV: "development",
        PORT: 3000,
        PATH: process.env.HOME + "/.nvm/versions/node/v20.20.2/bin:" + process.env.PATH,
      },
      watch: false,
      autorestart: true,
      max_restarts: 10,
      restart_delay: 2000,
    },
    {
      name: "kinzo-care-v2",
      script: "node_modules/.bin/next",
      args: "dev --turbopack -p 3001",
      cwd: "/Users/avinashb/Projects/kinzo-care",
      env: {
        NODE_ENV: "development",
        PORT: 3001,
        PATH: process.env.HOME + "/.nvm/versions/node/v20.20.2/bin:" + process.env.PATH,
      },
      watch: false,
      autorestart: true,
      max_restarts: 10,
      restart_delay: 2000,
    },
  ],
};
