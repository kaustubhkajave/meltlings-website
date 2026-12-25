// Launch switch: when Meltlings can be downloaded, change false to true. Every page then links to the App Store.
const LIVE = false, APP_ID = '6851232816';

if (LIVE) {
  for (const soon of document.querySelectorAll('.soon')) {
    const get = document.createElement('a'); get.className = 'get'; get.href = 'https://apps.apple.com/app/id' + APP_ID; get.textContent = 'Get it on the App Store'; soon.replaceWith(get);
  }
  const banner = document.createElement('meta'); banner.name = 'apple-itunes-app'; banner.content = 'app-id=' + APP_ID; document.head.append(banner);
}
