const offlineRoot = new URL('./',location.href).href;
const offlinePointer = offlineRoot + 'offline-version';
let downloading = false;
let installEvent;
window.addEventListener('beforeinstallprompt',event => {
  event.preventDefault();
  installEvent = event;
  const button = document.getElementById('install');
  button.hidden = false;
  button.onclick = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    installEvent = null;
    button.hidden = true;
  };
});

async function offlineStatus() {
  const status = document.getElementById('offline-status');
  const button = document.getElementById('download');
  if (downloading) return;
  if (!navigator.serviceWorker || !window.caches) {
    status.textContent = 'Offline storage is unavailable in this browser.';
    button.hidden = true;
    return;
  }
  const settings = await caches.open(offlineRoot + 'settings');
  const active = await settings.match(offlinePointer);
  status.textContent = active ? 'Saved on this device. Refresh the download after new papers are added.' :
    'Save all subjects, solutions and diagrams on this device (about 15 MB). AI chat requires internet.';
  button.textContent = active ? 'Update download' : 'Download papers';
}

async function downloadLibrary() {
  if (downloading) return;
  const status = document.getElementById('offline-status');
  const button = document.getElementById('download');
  const name = offlineRoot + 'library-' + Date.now();
  downloading = button.disabled = true;
  status.textContent = 'Preparing library…';
  try {
    const registration = await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
    if (registration.scope !== offlineRoot) throw Error('Unexpected scope');
    const settings = await caches.open(offlineRoot + 'settings');
    const previous = await settings.match(offlinePointer);
    const cache = await caches.open(name);
    const list = await (await fetch('offline-files.json',{cache:'reload'})).json();
    for (let i=0; i<list.length; i+=6) {
      await cache.addAll(list.slice(i,i+6).map(path => new Request(new URL(path,offlineRoot),{cache:'reload'})));
      status.textContent = 'Saving library · ' + Math.min(100, Math.round((i+6)*100/list.length)) + '%';
    }
    // Switch only after the new snapshot is complete.
    await settings.put(offlinePointer,new Response(name));
    if (previous) await caches.delete(await previous.text()).catch(() => {});
    status.textContent = 'Ready offline. Papers, solutions and figures are saved on this device.';
    button.textContent = 'Update download';
  } catch (err) {
    await caches.delete(name);
    status.textContent = 'Download failed. Check your connection and available storage, then retry.';
    console.warn(err);
  } finally {
    downloading = button.disabled = false;
  }
}
