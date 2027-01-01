// Finds the newest release, starts the download for this device, then goes straight back.
// The page stays empty (see .quiet in _layouts/default.html) unless something has to be picked.
(async () => {
  const $ = id => document.getElementById(id);
  const { project, repo, home } = document.querySelector('.get').dataset;
  const releasePage = `https://github.com/GunSweat/${repo}/releases/latest`;

  // Visitors from this website go back to it, everyone else to the GitHub profile
  const from = document.referrer.startsWith(location.origin + home) && !/\/download\/?$/.test(document.referrer);
  const back = from ? document.referrer : 'https://github.com/GunSweat';
  const place = from ? 'the previous page' : 'GitHub';
  const show = () => document.documentElement.classList.remove('quiet');
  $('back').href = back;
  $('back').textContent = `Back to ${place}`;

  const ua = navigator.userAgent;
  const device =
    /Android/i.test(ua) ? 'Android' :
    /iPhone|iPad|iPod/i.test(ua) ? 'iPhone or iPad' :
    /Windows/i.test(ua) ? 'Windows' :
    /Mac OS X|Macintosh/i.test(ua) ? 'macOS' :
    /CrOS/i.test(ua) ? 'ChromeOS' :
    /Linux/i.test(ua) ? (/aarch64|armv|riscv/i.test(ua) ? 'Linux on ARM' : 'Linux') : 'this device';

  const app = [
    [/\.apk$/, 'Android', 'Android'],
    [/windows.*\.exe$/, 'Windows', 'Windows'],
    [/linux-x86_64$/, 'Linux', 'Linux'],
  ];
  // [file name, label, device it is picked for]
  const kinds = {
    mobilescreen: app,
    mobilemic: app,
    easymic: [
      [/\.deb$/, 'Debian, Ubuntu, Mint (.deb)', /Ubuntu|Debian/i.test(ua) && 'Linux'],
      [/\.rpm$/, 'Fedora, openSUSE (.rpm)', /Fedora|SUSE/i.test(ua) && 'Linux'],
      [/\.pkg\.tar\.zst$/, 'Arch, CachyOS, Manjaro (.pkg.tar.zst)', /Arch Linux|Manjaro/i.test(ua) && 'Linux'],
      [/linux.*\.tar\.gz$/, 'Any Linux (.tar.gz)', 'Linux'],
      [/windows.*\.zip$/, 'Windows test build, does not process sound', null],
    ],
  };

  // Going back in history shows the old page at once, at the same scroll position
  const leave = () => {
    const known = from || document.referrer.startsWith('https://github.com/');
    if (!known || history.length < 2) return location.replace(back);
    const plan = setTimeout(() => location.replace(back), 1500);
    addEventListener('pagehide', () => clearTimeout(plan), { once: true });
    history.back();
  };
  // Coming here with the browser's forward button
  addEventListener('pageshow', e => { if (e.persisted) show(); });

  const wait = ms => new Promise(done => setTimeout(done, ms));
  const download = async file => {
    $('say').textContent = `Your download is starting: ${file.label}.`;
    $('leave').hidden = false;
    location.href = file.url; // a file, so this page stays open
    // Leaving before GitHub has answered would cancel the download. A page cannot see that
    // answer, so ask for the same address a second time, without the file itself.
    const probe = new AbortController();
    await Promise.race([
      fetch(file.url, { method: 'HEAD', mode: 'no-cors', cache: 'no-store', signal: probe.signal }).catch(() => wait(4000)),
      wait(8000),
    ]);
    probe.abort();
    await wait(400);
    leave();
  };

  const list = (title, files) => {
    $('files-title').textContent = title;
    for (const file of files) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button';
      button.textContent = file.label;
      button.addEventListener('click', () => download(file));
      const li = document.createElement('li');
      li.append(button);
      document.querySelector('.files').append(li);
    }
    $('files').hidden = !files.length;
  };

  let release;
  try {
    const answer = await fetch(`https://api.github.com/repos/GunSweat/${repo}/releases/latest`, { signal: AbortSignal.timeout(8000) });
    if (!answer.ok) throw new Error(answer.status);
    release = await answer.json();
  } catch {
    $('say').textContent = 'The newest version could not be looked up. Opening the release page.';
    location.replace(releasePage);
    return;
  }
  const assets = release.assets.map(a => ({ name: a.name, url: a.browser_download_url }));

  if (project === 'pmb') {
    const tag = encodeURIComponent(release.tag_name);
    const file = ext => ({ label: `source code (.${ext})`, url: `https://github.com/GunSweat/${repo}/archive/refs/tags/${tag}.${ext}` });
    list('Files', [file('zip'), file('tar.gz')]);
    return download(file('zip'));
  }

  if (project === 'fakehorizon') {
    // A browser cannot know the Minecraft version, so this one has to be picked
    const files = assets
      .map(a => ({ ...a, version: a.name.match(/\+mc([\d.]+)\.jar$/)?.[1] }))
      .filter(a => a.version)
      .sort((a, b) => b.version.localeCompare(a.version, 'en', { numeric: true }))
      .map(a => ({ ...a, label: `Minecraft ${a.version}` }));
    if (!files.length) return location.replace(releasePage);
    $('say').textContent = 'Which Minecraft version do you play? Only 26.x can join Horizon servers.';
    list('Minecraft version', files);
    return show();
  }

  const files = kinds[project].flatMap(([pattern, label, target]) => {
    const asset = assets.find(a => pattern.test(a.name));
    return asset ? [{ ...asset, label, target }] : [];
  });
  if (!files.length) return location.replace(releasePage);
  const match = files.find(f => f.target === device);
  if (match) {
    list('Other files', files.filter(f => f !== match));
    return download(match);
  }
  $('say').textContent = `There is no version for ${device}. You can still download one for another device.`;
  list('Files', files);
  show();
})();
