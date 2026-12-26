// Ręcznie wybrane zamienniki: program -> [nazwa, adres]; G/x = github.com/x
window.PICKS = (() => {
  const raw = {
    "Photoshop": ["media|GIMP|https://www.gimp.org","Krita|https://krita.org","Photopea (free, not open source)|https://www.photopea.com","darktable|G/darktable-org/darktable","RawTherapee|G/Beep6581/RawTherapee"],
    "Illustrator": ["Inkscape|https://inkscape.org","Penpot|G/penpot/penpot","Graphite|G/GraphiteEditor/Graphite","Boxy SVG (paid)|https://boxy-svg.com"],
    "Figma": ["Penpot|G/penpot/penpot","Lunacy (free, not open source)|https://icons8.com/lunacy","Akira|G/akiraux/Akira"],
    "Premiere Pro": ["Kdenlive|https://kdenlive.org","Shotcut|G/mltframework/shotcut","OpenShot|G/OpenShot/openshot-qt","Olive|G/olive-editor/olive","DaVinci Resolve (free, not open source)|https://www.blackmagicdesign.com/products/davinciresolve"],
    "After Effects": ["Natron|G/NatronGitHub/Natron","Blender|https://www.blender.org","Friction|G/friction2d/friction"],
    "Microsoft Office": ["LibreOffice|https://www.libreoffice.org","ONLYOFFICE|G/ONLYOFFICE/DesktopEditors","Collabora Online|G/CollaboraOnline/online","CryptPad|G/cryptpad/cryptpad"],
    "Notion": ["AppFlowy|G/AppFlowy-IO/AppFlowy","AFFiNE|G/toeverything/AFFiNE","Outline|G/outline/outline","Joplin|G/laurent22/joplin","Logseq|G/logseq/logseq","SiYuan|G/siyuan-note/siyuan"],
    "Discord": ["Revolt / Stoat|G/stoatchat","Element (Matrix)|G/element-hq/element-web","Mumble|G/mumble-voip/mumble","Rocket.Chat|G/RocketChat/Rocket.Chat"],
    "Slack": ["Mattermost|G/mattermost/mattermost","Rocket.Chat|G/RocketChat/Rocket.Chat","Zulip|G/zulip/zulip"],
    "Zoom": ["Jitsi Meet|G/jitsi/jitsi-meet","BigBlueButton|G/bigbluebutton/bigbluebutton","MiroTalk|G/miroslavpejic85/mirotalk"],
    "Spotify": ["Navidrome|G/navidrome/navidrome","Jellyfin|G/jellyfin/jellyfin","Funkwhale|https://www.funkwhale.audio","Strawberry|G/strawberrymusicplayer/strawberry"],
    "Netflix / Plex": ["Jellyfin|G/jellyfin/jellyfin","Kodi|G/xbmc/xbmc","Stremio|https://www.stremio.com"],
    "Google Photos": ["Immich|G/immich-app/immich","PhotoPrism|G/photoprism/photoprism","Ente|G/ente-io/ente"],
    "Google Drive / Dropbox": ["Nextcloud|G/nextcloud/server","Syncthing|G/syncthing/syncthing","Seafile|G/haiwen/seafile","ownCloud|G/owncloud/ocis"],
    "Gmail": ["Thunderbird|https://www.thunderbird.net","Mailcow|G/mailcow/mailcow-dockerized","Stalwart|G/stalwartlabs/stalwart"],
    "Google Calendar": ["Radicale|G/Kozea/Radicale","Cal.com|G/calcom/cal.com","Nextcloud Calendar|G/nextcloud/calendar"],
    "Google Maps": ["OpenStreetMap|https://www.openstreetmap.org","Organic Maps|G/organicmaps/organicmaps","OsmAnd|G/osmandapp/OsmAnd"],
    "Chrome": ["Firefox|https://www.mozilla.org/firefox/","Brave|G/brave/brave-browser","LibreWolf|https://librewolf.net","Ungoogled Chromium|G/ungoogled-software/ungoogled-chromium"],
    "LastPass / 1Password": ["Bitwarden|G/bitwarden/clients","Vaultwarden|G/dani-garcia/vaultwarden","KeePassXC|G/keepassxreboot/keepassxc"],
    "Acrobat": ["Stirling PDF|G/Stirling-Tools/Stirling-PDF","PDF Arranger|G/pdfarranger/pdfarranger","Okular|https://okular.kde.org","Xournal++|G/xournalpp/xournalpp"],
    "WinRAR": ["7-Zip|https://www.7-zip.org","NanaZip|G/M2Team/NanaZip","PeaZip|G/peazip/PeaZip"],
    "TeamViewer": ["RustDesk|G/rustdesk/rustdesk","Sunshine + Moonlight|G/LizardByte/Sunshine","Remmina|https://remmina.org"],
    "VMware": ["VirtualBox|https://www.virtualbox.org","QEMU|https://www.qemu.org","virt-manager|G/virt-manager/virt-manager","Proxmox VE|https://www.proxmox.com"],
    "ChatGPT": ["Ollama|G/ollama/ollama","Open WebUI|G/open-webui/open-webui","Jan|G/janhq/jan","LibreChat|G/danny-avila/LibreChat"],
    "GitHub": ["Forgejo|https://forgejo.org","Gitea|G/go-gitea/gitea","GitLab CE|https://about.gitlab.com"],
    "Visual Studio Code": ["VSCodium|G/VSCodium/vscodium","Zed|G/zed-industries/zed","Neovim|G/neovim/neovim","Lapce|G/lapce/lapce"],
    "Postman": ["Bruno|G/usebruno/bruno","Hoppscotch|G/hoppscotch/hoppscotch","HTTPie|G/httpie/cli"],
    "FL Studio / Ableton": ["LMMS|G/LMMS/lmms","Ardour|G/Ardour/ardour","Zrythm|G/zrythm/zrythm"],
    "Windows Snipping Tool": ["ShareX|G/ShareX/ShareX","Flameshot|G/flameshot-org/flameshot","Greenshot|G/greenshot/greenshot"],
    "Trello / Jira": ["Plane|G/makeplane/plane","Vikunja|G/go-vikunja/vikunja","Planka|G/plankanban/planka","OpenProject|G/opf/openproject"],
    "Google Analytics": ["Plausible|G/plausible/analytics","Umami|G/umami-software/umami","Matomo|G/matomo-org/matomo"],
    "Zapier": ["n8n (source available)|G/n8n-io/n8n","Activepieces|G/activepieces/activepieces","Node-RED|G/node-red/node-red"]
  };
  raw.Photoshop[0] = "GIMP|https://www.gimp.org";
  const out = {};
  for (const [app, list] of Object.entries(raw))
    out[app] = list.map(s => { const [n, u] = s.split("|"); return [n, u.replace(/^G\//, "https://github.com/")]; });
  return out;
})();
