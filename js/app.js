/* app.js — bootstrap */
(function () {
  DB.init();

  // root redirect
  Router.routes["/"] = { render: () => Router.go("#/dashboard") };

  Router.init();
})();
