/* ==============================================
   NurtureAI — Main JavaScript
   Handles: AI Generator, FAQ, Mobile Nav, Toast
   ============================================== */

// ── TOAST ──────────────────────────────────────
function showToast(message, duration = 3500) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), duration);
}

// ── MOBILE NAV ─────────────────────────────────
(function initMobileNav() {
  const toggle   = document.getElementById('navToggle');
  const nav      = document.getElementById('mobileNav');
  const closeBtn = document.getElementById('navClose');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => nav.classList.add('open'));
  closeBtn && closeBtn.addEventListener('click', () => nav.classList.remove('open'));
  nav.addEventListener('click', (e) => {
    if (e.target === nav) nav.classList.remove('open');
  });

  // Close on link click
  nav.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => nav.classList.remove('open'))
  );
})();

// ── FAQ ACCORDION ──────────────────────────────
(function initFAQ() {
  document.querySelectorAll('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });
})();

// ── TOPIC CHIPS ────────────────────────────────
(function initChips() {
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const input = document.getElementById('heroTopicInput');
      if (input) {
        input.value = chip.dataset.topic;
        input.focus();
      }
      document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
    });
  });
})();

// ── MOCK ACTIVITY DATA ─────────────────────────
// Sample activities shown when the generator is used (no API needed)
const MOCK_ACTIVITIES = {
  default: {
    explanation: 'Learning happens best when it feels like play! This activity uses things you already have at home to make the topic come alive for your child.',
    materials: ['Paper', 'Pencil or pen', 'Household items'],
    steps: [
      'Sit with your child at a table with no distractions.',
      'Read the topic together out loud — make it sound exciting!',
      'Use the materials to act out or draw the concept.',
      'Ask your child to explain it back to you in their own words.',
      'Celebrate together — give a high five or a sticker!'
    ],
    time: '10–15 minutes | Ages 5–12'
  },
  fractions: {
    explanation: 'Fractions show us how to split something into equal parts. Half a pizza, a quarter of an orange — your child sees fractions every day!',
    materials: ['1 sheet of paper', 'Pencil', 'Scissors (optional)', 'A snack like bread or fruit'],
    steps: [
      'Fold a sheet of paper in half. Show your child: this is ½ (one half).',
      'Fold it again to make 4 equal parts. This is ¼ (one quarter).',
      'Write the fractions on each section.',
      'Use a snack — cut or break it into equal parts and name each fraction.',
      'Ask: "If we have 4 pieces and eat 1, what fraction is left?" (Answer: ¾)'
    ],
    time: '10 minutes | Ages 6–9'
  },
  'water cycle': {
    explanation: 'The water cycle is how water travels from the ground up to clouds and back again as rain. It never stops — it goes round and round!',
    materials: ['A clear plastic bag', 'A little water', 'A blue marker', 'Tape', 'A sunny window'],
    steps: [
      'Pour a small amount of water into the plastic bag.',
      'Seal the bag tightly and tape it to a sunny window.',
      'Draw arrows on the bag: up for evaporation, clouds at the top, drops for rain.',
      'Check back in an hour — you will see droplets forming at the top.',
      'Explain: the heat makes water rise (evaporation), cool air makes it fall (rain).'
    ],
    time: '15 minutes + wait time | Ages 7–11'
  },
  adjectives: {
    explanation: 'Adjectives are describing words. They tell us what something looks, feels, sounds, smells, or tastes like. They make sentences colourful!',
    materials: ['Paper', 'Pen', 'Any 5 objects from around the house'],
    steps: [
      'Collect 5 random objects — a cup, a sock, a toy, a fruit, a book.',
      'Pick one object and ask your child: "Describe this using 3 words."',
      'Write down their describing words — these are adjectives!',
      'Challenge them: can they use the adjectives in a full sentence?',
      'Take turns — you describe an object and let them guess what it is.'
    ],
    time: '10 minutes | Ages 5–10'
  },
  addition: {
    explanation: 'Addition means putting numbers together to find a total. We use it every day — counting fruit, sharing sweets, and much more!',
    materials: ['Small objects to count (stones, buttons, pasta)', 'Paper', 'Pencil'],
    steps: [
      'Put 3 stones in one group and 4 in another. Ask: how many total?',
      'Count them together by pushing both groups into one pile.',
      'Write it as a sum: 3 + 4 = 7.',
      'Make it fun — use sweets, pasta, or coins instead of stones.',
      'Try bigger numbers as your child gets confident!'
    ],
    time: '10 minutes | Ages 4–7'
  },
  shapes: {
    explanation: 'Shapes are everywhere — in windows, wheels, books, and food! Learning shapes helps children understand the world around them.',
    materials: ['Paper', 'Crayons or pencil', 'Objects around the house'],
    steps: [
      'Walk around the room together and find one circle, square, and triangle.',
      'Draw each shape on paper and write its name.',
      'Trace the shapes using real objects (a cup for circle, a book for rectangle).',
      'Ask your child to draw their own shape and guess what object it matches.',
      'Count the sides of each shape together — triangles have 3, squares have 4!'
    ],
    time: '10 minutes | Ages 4–7'
  },
  plants: {
    explanation: 'Plants grow from seeds and need sun, water, and soil to survive. Watching a plant grow teaches children about patience and nature!',
    materials: ['A small cup or bottle cap', 'Soil or cotton wool', 'Any seed (bean, lemon pip, avocado)', 'Water'],
    steps: [
      'Fill the cup with damp soil or wet cotton wool.',
      'Push a seed gently into the middle.',
      'Place it near a window and water it a little every day.',
      'Keep a simple chart — draw what you see each day.',
      'Talk about what plants need: water, sunlight, and air.'
    ],
    time: '10 minutes to set up, ongoing | Ages 5–12'
  }
};

function getMockActivity(topic) {
  const key = topic.toLowerCase().replace(/[^a-z\s]/g, '').trim();
  // Check for keyword matches
  for (const [name, data] of Object.entries(MOCK_ACTIVITIES)) {
    if (name !== 'default' && key.includes(name)) return { ...data, topic };
  }
  // Return default with topic name injected
  return { ...MOCK_ACTIVITIES.default, topic };
}

function buildActivityHTML(activity) {
  const { topic, explanation, materials, steps, time } = activity;

  const materialsHTML = materials.map(m =>
    `<span style="background:var(--green-pale);color:var(--green-dark);padding:4px 12px;border-radius:99px;font-size:0.8rem;font-weight:700;">${m}</span>`
  ).join('');

  const stepsHTML = steps.map((s, i) => `
    <div class="act-step">
      <div class="act-step-num">${i + 1}</div>
      <div style="font-size:0.9rem;">${s}</div>
    </div>`
  ).join('');

  return `
    <div class="act-section">
      <div class="act-section-title">📖 What is ${topic}?</div>
      <p style="font-size:0.9rem;color:var(--gray-800);">${explanation}</p>
    </div>
    <div class="act-section">
      <div class="act-section-title">🧺 You'll Need</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">${materialsHTML}</div>
    </div>
    <div class="act-section">
      <div class="act-section-title">✅ Steps</div>
      ${stepsHTML}
    </div>
    <div style="background:var(--green-pale);border-radius:8px;padding:10px 14px;font-size:0.82rem;font-weight:700;color:var(--green-dark);">
      ⏱ ${time}
    </div>
  `;
}

async function generateActivity(topic) {
  if (!topic || !topic.trim()) {
    showToast('Please enter a topic first!');
    return;
  }

  const btn       = document.getElementById('heroGenerateBtn');
  const btnText   = document.getElementById('heroBtnText');
  const btnLoader = document.getElementById('heroBtnLoader');
  const actCard   = document.getElementById('activityCard');
  const actBody   = document.getElementById('activityBody');
  const actTopic  = document.getElementById('activityTopic');

  if (!btn) return;

  // Loading state
  btn.disabled = true;
  btnText.style.display   = 'none';
  btnLoader.style.display = 'flex';
  if (actCard) actCard.style.display = 'none';

  // Simulate a brief loading delay so it feels real
  await new Promise(r => setTimeout(r, 1200));

  const activity = getMockActivity(topic.trim());
  actTopic.textContent = topic.trim();
  actBody.innerHTML    = buildActivityHTML(activity);
  actCard.style.display = 'block';
  actCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  btn.disabled = false;
  btnText.style.display   = 'inline';
  btnLoader.style.display = 'none';
}

// ── HERO GENERATOR EVENTS ──────────────────────
(function initGenerator() {
  const btn   = document.getElementById('heroGenerateBtn');
  const input = document.getElementById('heroTopicInput');

  if (btn && input) {
    btn.addEventListener('click', () => generateActivity(input.value.trim()));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') generateActivity(input.value.trim());
    });
  }

  // Close activity card
  const closeBtn = document.getElementById('activityClose');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      document.getElementById('activityCard').style.display = 'none';
    });
  }

  // Regenerate button
  const regenBtn = document.getElementById('regenerateBtn');
  if (regenBtn) {
    regenBtn.addEventListener('click', () => {
      const input = document.getElementById('heroTopicInput');
      generateActivity(input ? input.value.trim() : '');
    });
  }

  // WhatsApp Share
  const shareBtn = document.getElementById('shareBtn');
  if (shareBtn) {
    shareBtn.addEventListener('click', () => {
      const topic = document.getElementById('activityTopic');
      const body  = document.getElementById('activityBody');
      if (!topic || !body) return;
      const text = `🌱 NurtureAI Activity: ${topic.textContent}\n\n${body.innerText}\n\nTry it free: https://nurtureai.com`;
      const url  = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank');
    });
  }
})();

// ── SCROLL REVEAL ─────────────────────────────
(function initScrollReveal() {
  const els = document.querySelectorAll('.step-card, .testimonial-card, .price-card, .challenge-item, .solution-item');
  if (!('IntersectionObserver' in window)) {
    els.forEach(el => el.style.opacity = '1');
    return;
  }
  els.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
  });
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
        }, 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  els.forEach(el => observer.observe(el));
})();