# Website for portresgame.com: the landing page and the privacy policy, served by nginx.
# Built by Coolify on the owner's server (build pack "Dockerfile", base directory "/", Dockerfile "/site/Dockerfile", port 80;
# nginx also listens on 3000, Coolify's default, so a reset port setting does not take the site down).
# The files stay where they are in public/ so GitHub Pages keeps publishing the same pages under /landing/.
FROM nginx:1.27-alpine
COPY site/nginx.conf /etc/nginx/conf.d/default.conf
COPY public/landing/ /usr/share/nginx/html/
COPY public/privacy.html /usr/share/nginx/html/privacy.html
COPY public/terms.html /usr/share/nginx/html/terms.html
COPY public/app-ads.txt /usr/share/nginx/html/app-ads.txt
COPY public/icons/ /usr/share/nginx/html/icons/
EXPOSE 80 3000
