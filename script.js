const elMessages = document.getElementById('messages');
const elInput = document.getElementById('input');
const elSend = document.getElementById('sendBtn');
const elClear = document.getElementById('clearBtn');

// Change this to your deployed API endpoint (server) when ready.
// Example: https://your-domain.com/api/chat
const API_ENDPOINT = '/api/chat';

function escapeHtml(str){
  return str
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;');
}

// Lightweight markdown-ish formatting: headings and bullet points
function formatBotText(text){
  const safe = escapeHtml(text);
  const lines = safe.split('\n');

  // Convert lines that look like "عنوان:" to a heading
  const htmlLines = lines.map(line => {
    const t = line.trim();
    if (!t) return '';

    // Heading: "###" or "عنوان:" or "-" lists
    if (t.startsWith('###')) {
      return `<h3>${t.replace(/^###\s*/, '')}</h3>`;
    }
    if (/^[^\d\W][^:]{2,40}:$/.test(t)) {
      return `<h3>${t.replace(/:$/, '')}</h3>`;
    }
    return `<div>${line}</div>`;
  });

  // Build bullet lists from lines that start with - or •
  let out = [];
  let inList = false;
  for (const raw of htmlLines){
    const plain = raw.replace(/<[^>]+>/g, '').trim();
    const isBullet = plain.startsWith('- ') || plain.startsWith('• ');

    if (isBullet){
      if (!inList){ out.push('<ul>'); inList = true; }
      out.push(`<li>${raw.replace(/^<div>\s*[-•]\s*/,'<div>').replace(/^<div>\s*/,'').replace(/<\/div>$/,'')}</li>`);
    } else {
      if (inList){ out.push('</ul>'); inList = false; }
      out.push(raw);
    }
  }
  if (inList) out.push('</ul>');

  return out.filter(Boolean).join('');
}

function addMessage(role, text){
  const row = document.createElement('div');
  row.className = `bubbleRow ${role}`;

  const avatar = document.createElement('div');
  avatar.className = `avatar ${role}`;
  avatar.textContent = role === 'user' ? 'أ' : 'م';

  const bubble = document.createElement('div');
  bubble.className = `bubble ${role}`;

  if (role === 'bot') {
    bubble.innerHTML = formatBotText(text);
  } else {
    bubble.textContent = text;
  }

  if (role === 'user') {
    row.appendChild(avatar);
    row.appendChild(bubble);
  } else {
    row.appendChild(bubble);
    row.appendChild(avatar);
  }

  elMessages.appendChild(row);
  elMessages.scrollTop = elMessages.scrollHeight;
}

async function send(){
  const msg = elInput.value.trim();
  if (!msg) return;

  addMessage('user', msg);
  elInput.value = '';
  autoGrow();

  elSend.disabled = true;
  const thinkingId = crypto.randomUUID();
  addMessage('bot', '… لحظة، عم بدوّر لك على أفضل جواب');

  try{
    const res = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({message: msg})
    });

    const data = await res.json().catch(()=> ({}));
    const reply = data?.reply || (res.ok ? 'تم.' : `خطأ: ${res.status}`);

    // Replace last bot message (thinking) by removing it and adding the real one
    elMessages.lastElementChild?.remove();
    addMessage('bot', reply);
  }catch(e){
    elMessages.lastElementChild?.remove();
    addMessage('bot', 'صار في مشكلة بالاتصال بالسيرفر. إذا لسه مش مركّب API، هذا طبيعي.');
  }finally{
    elSend.disabled = false;
    elInput.focus();
  }
}

function autoGrow(){
  elInput.style.height = 'auto';
  elInput.style.height = Math.min(elInput.scrollHeight, 160) + 'px';
}

elSend.addEventListener('click', send);
elClear.addEventListener('click', () => {
  elMessages.innerHTML = '';
  addMessage('bot', 'أهلًا! اسألني عن أي شيء يخص السيارات داخل MotorsSooq.');
});
elInput.addEventListener('input', autoGrow);
elInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey){
    e.preventDefault();
    send();
  }
});

// initial
addMessage('bot', 'أهلًا! 👋\n\nاكتب سؤالك عن السيارات أو ارسل رابط إعلان من MotorsSooq وسأساعدك.');
elInput.focus();
autoGrow();
