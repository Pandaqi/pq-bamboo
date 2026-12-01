import { defineConfig } from "vitepress";

export default defineConfig({
    title: "PQ Bamboo",
    description: "A tiny programming language and code editor for the browser, built to teach programming.",
    base: "/pq-bamboo/",
    cleanUrls: true,
    themeConfig: {
        nav: [
            { text: "Guide", link: "/guide/getting-started" },
            { text: "Reference", link: "/reference/api" },
        ],
        sidebar: [
            {
                text: "Guide",
                items: [
                    { text: "Getting started", link: "/guide/getting-started" },
                    { text: "On a page", link: "/guide/on-a-page" },
                    { text: "Hugo", link: "/guide/hugo" },
                ],
            },
            {
                text: "Language",
                items: [
                    { text: "Values and variables", link: "/language/basics" },
                    { text: "Conditions and loops", link: "/language/control-flow" },
                    { text: "Bags", link: "/language/bags" },
                    { text: "Machines", link: "/language/machines" },
                ],
            },
            {
                text: "Reference",
                items: [
                    { text: "API", link: "/reference/api" },
                    { text: "Configuration", link: "/reference/config" },
                ],
            },
        ],
        socialLinks: [{ icon: "github", link: "https://github.com/Pandaqi/pq-bamboo" }],
        search: { provider: "local" },
        outline: { level: [2, 3] },
        editLink: {
            pattern: "https://github.com/Pandaqi/pq-bamboo/edit/main/docs/:path",
            text: "Edit this page on GitHub",
        },
        footer: {
            message: "Released under the MIT license.",
            copyright: "Made by Pandaqi.",
        },
    },
});
