# mydmx.live

The website for MyDMX Live, served by GitHub Pages at https://mydmx.live.

The source of truth is `website/` in the private MyDMX Live project
(`../DMX Control/website`). Edit it there, then copy it here and push:

    rsync -a --delete --exclude .git --exclude CNAME --exclude .nojekyll --exclude README.md --exclude .DS_Store "../DMX Control/website/" ./

Hosting: the domain is registered at GoDaddy; its DNS is on Cloudflare (A
records to GitHub Pages, `www` to mkulinich.github.io, DNS-only). Email to
hello@mydmx.live is forwarded by Cloudflare Email Routing.
