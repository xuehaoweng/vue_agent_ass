import { createApp } from "vue";
import { createPinia } from "pinia";
import { createRouter, createWebHashHistory } from "vue-router";
import ElementPlus from "element-plus";
import "element-plus/dist/index.css";
import App from "./App.vue";
import ChatView from "./views/ChatView.vue";

const routes = [
  { path: "/", component: ChatView },
  { path: "/chat/:threadId", component: ChatView, props: true },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.use(ElementPlus, { size: "default" });
app.mount("#app");
