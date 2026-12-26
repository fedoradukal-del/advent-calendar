/* =========================================================
   TELEGRAM BOT API INTEGRATION (has_spoiler=true) + SIMULATION
   ========================================================= */
window.AdventTelegram = (() => {
  function formatCaption(template, dayObj) {
    const tpl = (template || 'День {day} · {title}\n\n{note}').trim();
    return tpl
      .replaceAll('{day}', String(dayObj.day))
      .replaceAll('{title}', dayObj.title || `День ${dayObj.day}`)
      .replaceAll('{note}', dayObj.note || '')
      .trim()
      .slice(0, 1020);
  }

  async function dataUriToBlob(dataUri) {
    // Handles SVG data URIs by rasterizing them to JPEG so Telegram sendPhoto accepts them
    if (dataUri.startsWith('data:image/svg+xml')) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 800;
          canvas.height = 1000;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, 800, 1000);
          canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Не удалось сконвертировать SVG в JPEG'));
          }, 'image/jpeg', 0.9);
        };
        img.onerror = () => reject(new Error('Ошибка загрузки изображения'));
        img.src = dataUri;
      });
    }
    const res = await fetch(dataUri);
    return await res.blob();
  }

  async function sendLiveToTelegram(dayObj, config) {
    const token = (config.token || '').trim();
    const chatId = (config.chatId || '').trim();
    if (!token || !chatId) {
      throw new Error('Заполни Bot Token и Chat ID в настройках Telegram-бота');
    }
    const photos = dayObj.photos || [];
    if (!photos.length) {
      throw new Error('В этом дне нет фото для отправки');
    }

    const caption = formatCaption(config.captionTemplate, dayObj);
    const hasSpoiler = dayObj.spoilerDefault !== false;
    const base = `https://api.telegram.org/bot${token}`;

    if (photos.length === 1) {
      const blob = await dataUriToBlob(photos[0]);
      const fd = new FormData();
      fd.append('chat_id', chatId);
      fd.append('photo', blob, `day-${dayObj.day}.jpg`);
      fd.append('caption', caption);
      fd.append('has_spoiler', hasSpoiler ? 'true' : 'false');

      const resp = await fetch(`${base}/sendPhoto`, { method: 'POST', body: fd });
      const data = await resp.json();
      if (!data.ok) throw new Error(data.description || 'Telegram API вернул ошибку');
      return { mode: 'live', count: 1, hasSpoiler };
    }

    // Multiple photos -> sendMediaGroup with has_spoiler on every item
    const fd = new FormData();
    fd.append('chat_id', chatId);
    const media = [];
    for (let i = 0; i < Math.min(10, photos.length); i++) {
      const blob = await dataUriToBlob(photos[i]);
      const key = `file${i}`;
      fd.append(key, blob, `day-${dayObj.day}-${i + 1}.jpg`);
      const item = {
        type: 'photo',
        media: `attach://${key}`,
        has_spoiler: hasSpoiler
      };
      if (i === 0) item.caption = caption;
      media.push(item);
    }
    fd.append('media', JSON.stringify(media));

    const resp = await fetch(`${base}/sendMediaGroup`, { method: 'POST', body: fd });
    const data = await resp.json();
    if (!data.ok) throw new Error(data.description || 'Telegram API вернул ошибку');
    return { mode: 'live', count: media.length, hasSpoiler };
  }

  return {
    formatCaption,
    sendLiveToTelegram
  };
})();
