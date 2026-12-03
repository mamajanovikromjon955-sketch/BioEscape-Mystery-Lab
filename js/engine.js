// BIO-QOCHISH: Multi-Zone Dynamic-Theme Bilingual (UZ / EN) Engine v3.0
class BioEscapeEngine {
  constructor() {
    this.lang = 'uz';
    this.currentZoneIdx = 0;
    this.currentWall = 0;
    this.inventory = [];
    this.selectedItemId = null;
    this.collectedIds = new Set();

    // Zone 1 states
    this.petriTested = false;
    this.microscopeFocused = false;

    // Zone 2 states
    this.dnaTemplate = ['A', 'T', 'G', 'C', 'A', 'G', 'T', 'C', 'A'];
    this.dnaComplement = ['?', '?', '?', '?', '?', '?', '?', '?', '?'];
    this.dnaHelixSolved = false;
    this.chargaffSafeOpened = false;
    this.replicationSolved = false;

    // Zone 3 states (DNA 3'-CCA CTT TTA CTT-5' -> mRNA GGU GAA AAU GAA -> G E N E)
    this.mrnaCodons = ['GGU', 'GAA', 'AAU', 'GAA'];
    this.dnaTriplets = ['CCA', 'CTT', 'TTA', 'CTT'];
    this.selectedAminoAcids = ['?', '?', '?', '?'];
    this.ribosomeSolved = false;

    // Zone 4 states (Photosynthesis: 6 CO2 + 6 H2O -> 1 C6H12O6 + 6 O2 => 6616)
    this.photoCoeffs = [1, 1, 1, 1];
    this.photoEqSolved = false;
    this.lightLevel = 40;
    this.co2Level = 40;
    this.bubblesSolved = false;
    this.pigmentOrder = ['xlorofill_b', 'karotin', 'xlorofill_a', 'ksantofill'];
    this.chromaSolved = false;

    // Zone 5 states (Aquarium Food Chain: box code 0100 -> gambusia card -> key)
    this.aquaBoxOpened = false;
    this.aquariumRestored = false;

    // Zone 6 states (Cytology Mitosis: Slide 1=Ana(4), Slide 2=Meta(1), Slide 3=Telo(8), Slide 4=Pro(6) => 6148)
    this.activeSlideIdx = 0;
    this.slideFocusValues = [25, 25, 25, 25];
    this.slideFocusedFlags = [false, false, false, false];
    this.mitosisSequence = ['anaphase', 'metaphase', 'telophase', 'prophase'];
    this.mitosisSolved = false;

    // Zone 7 states (Human Skeleton: 6 parts + spine 7-12-5 => 7125)
    this.foundBones = new Set(); // 'skull', 'spine', 'ribcage', 'arms', 'pelvis', 'legs'
    this.placedBones = new Set();
    this.skeletonSolved = false;

    this.hintsUsed = 0;
    this.wrongCodeAttempts = 0;
    this.coins = 10;
    this.secondsElapsed = 0;
    this.keypadInput = '';
    this.keypadTarget = 'door';
    this.data = null;
    this.zone = null;

    this.itemsCatalog = {
      pipette: { id: 'pipette', icon: '🧪', name: { uz: 'Pipetka', en: 'Pipette' } },
      reagent: { id: 'reagent', icon: '💧', name: { uz: 'Reagent', en: 'Reagent' } },
      indicator: { id: 'indicator', icon: '⚗️', name: { uz: 'Indikator', en: 'Indicator' } },
      chargaff_note: { id: 'chargaff_note', icon: '📜', name: { uz: 'A=30% yozuv', en: 'A=30% Note' } },
      dna_fragment_2: { id: 'dna_fragment_2', icon: '🧬', name: { uz: 'Kod parchasi #2', en: 'Code Fragment #2' } },
      dna_fragment_3: { id: 'dna_fragment_3', icon: '🧬', name: { uz: 'Kod parchasi #3', en: 'Code Fragment #3' } },
      dna_fragment_4: { id: 'dna_fragment_4', icon: '🌿', name: { uz: 'Kod parchasi #4', en: 'Code Fragment #4' } },
      gambusia_card: { id: 'gambusia_card', icon: '🐟', name: { uz: 'Gambuziya', en: 'Gambusia' } },
      aqua_exit_key: { id: 'aqua_exit_key', icon: '🗝️', name: { uz: 'Akvarium kaliti', en: 'Aquarium Key' } },
      dna_fragment_5: { id: 'dna_fragment_5', icon: '🌊', name: { uz: 'Kod parchasi #5', en: 'Code Fragment #5' } },
      dna_fragment_6: { id: 'dna_fragment_6', icon: '🔬', name: { uz: 'Kod parchasi #6', en: 'Code Fragment #6' } },
      skeleton_kit: { id: 'skeleton_kit', icon: '🦴', name: { uz: 'Suyak qismlari', en: 'Skeleton Parts' } },
      dna_fragment_7: { id: 'dna_fragment_7', icon: '🦴', name: { uz: 'Kod parchasi #7', en: 'Code Fragment #7' } }
    };
  }

  async init() {
    try {
      const res = await fetch('data/levels.json');
      this.data = await res.json();
    } catch (e) {
      console.error('Failed to load levels.json', e);
      return;
    }
    this.loadProgress();
    this.zone = this.data.zones[this.currentZoneIdx] || this.data.zones[0];
    this.applyZoneTheme();
    this.bindEvents();
    this.renderAll();
    this.startTimer();
  }

  applyZoneTheme() {
    document.body.classList.remove('theme-zone-1', 'theme-zone-2', 'theme-zone-3', 'theme-zone-4', 'theme-zone-5', 'theme-zone-6', 'theme-zone-7');
    const cls = this.zone.themeClass || `theme-zone-${this.zone.id}`;
    document.body.classList.add(cls);
    if (window.bioAudio) window.bioAudio.setZone(this.zone.id);
  }

  saveProgress() {
    const state = {
      lang: this.lang,
      currentZoneIdx: this.currentZoneIdx,
      currentWall: this.currentWall,
      inventory: this.inventory,
      collectedIds: Array.from(this.collectedIds),
      petriTested: this.petriTested,
      microscopeFocused: this.microscopeFocused,
      dnaComplement: this.dnaComplement,
      dnaHelixSolved: this.dnaHelixSolved,
      chargaffSafeOpened: this.chargaffSafeOpened,
      replicationSolved: this.replicationSolved,
      selectedAminoAcids: this.selectedAminoAcids,
      ribosomeSolved: this.ribosomeSolved,
      coins: this.coins
    };
    localStorage.setItem('bio_qochish_save_v3', JSON.stringify(state));
  }

  loadProgress() {
    const raw = localStorage.getItem('bio_qochish_save_v3');
    if (!raw) return;
    try {
      const s = JSON.parse(raw);
      if (s.lang === 'uz' || s.lang === 'en') this.lang = s.lang;
      if (typeof s.currentZoneIdx === 'number') this.currentZoneIdx = s.currentZoneIdx;
      if (typeof s.currentWall === 'number') this.currentWall = s.currentWall;
      if (Array.isArray(s.inventory)) this.inventory = s.inventory;
      if (Array.isArray(s.collectedIds)) this.collectedIds = new Set(s.collectedIds);
      if (typeof s.petriTested === 'boolean') this.petriTested = s.petriTested;
      if (typeof s.microscopeFocused === 'boolean') this.microscopeFocused = s.microscopeFocused;
      if (Array.isArray(s.dnaComplement) && s.dnaComplement.length === 9) this.dnaComplement = s.dnaComplement;
      if (typeof s.dnaHelixSolved === 'boolean') this.dnaHelixSolved = s.dnaHelixSolved;
      if (typeof s.chargaffSafeOpened === 'boolean') this.chargaffSafeOpened = s.chargaffSafeOpened;
      if (typeof s.replicationSolved === 'boolean') this.replicationSolved = s.replicationSolved;
      if (Array.isArray(s.selectedAminoAcids) && s.selectedAminoAcids.length === 4) this.selectedAminoAcids = s.selectedAminoAcids;
      if (typeof s.ribosomeSolved === 'boolean') this.ribosomeSolved = s.ribosomeSolved;
      if (typeof s.coins === 'number') this.coins = s.coins;
    } catch (_) {}
  }

  switchZone(zoneIdx) {
    this.currentZoneIdx = zoneIdx;
    this.zone = this.data.zones[zoneIdx];
    this.currentWall = 0;
    this.hintsUsed = 0;
    this.wrongCodeAttempts = 0;
    this.secondsElapsed = 0;
    this.applyZoneTheme();
    this.renderAll();
    this.saveProgress();
  }

  resetCurrentZone() {
    this.currentWall = 0;
    this.hintsUsed = 0;
    this.wrongCodeAttempts = 0;
    this.secondsElapsed = 0;
    if (this.zone.id === 1) {
      this.inventory = this.inventory.filter(x => !['pipette', 'reagent', 'indicator'].includes(x));
      this.collectedIds.delete('pipette');
      this.collectedIds.delete('reagent');
      this.petriTested = false;
      this.microscopeFocused = false;
    } else if (this.zone.id === 2) {
      this.inventory = this.inventory.filter(x => !['chargaff_note', 'dna_fragment_2'].includes(x));
      this.dnaComplement = ['?', '?', '?', '?', '?', '?', '?', '?', '?'];
      this.dnaHelixSolved = false;
      this.chargaffSafeOpened = false;
      this.replicationSolved = false;
    } else if (this.zone.id === 3) {
      this.inventory = this.inventory.filter(x => x !== 'dna_fragment_3');
      this.selectedAminoAcids = ['?', '?', '?', '?'];
      this.ribosomeSolved = false;
    } else if (this.zone.id === 4) {
      this.inventory = this.inventory.filter(x => x !== 'dna_fragment_4');
      this.photoCoeffs = [1, 1, 1, 1];
      this.photoEqSolved = false;
      this.lightLevel = 40;
      this.co2Level = 40;
      this.bubblesSolved = false;
      this.pigmentOrder = ['xlorofill_b', 'karotin', 'xlorofill_a', 'ksantofill'];
      this.chromaSolved = false;
    } else if (this.zone.id === 5) {
      this.inventory = this.inventory.filter(x => !['gambusia_card', 'aqua_exit_key', 'dna_fragment_5'].includes(x));
      this.aquaBoxOpened = false;
      this.aquariumRestored = false;
    } else if (this.zone.id === 6) {
      this.inventory = this.inventory.filter(x => x !== 'dna_fragment_6');
      this.activeSlideIdx = 0;
      this.slideFocusValues = [25, 25, 25, 25];
      this.slideFocusedFlags = [false, false, false, false];
      this.mitosisSequence = ['anaphase', 'metaphase', 'telophase', 'prophase'];
      this.mitosisSolved = false;
    } else if (this.zone.id === 7) {
      this.inventory = this.inventory.filter(x => !['skeleton_kit', 'dna_fragment_7'].includes(x));
      this.foundBones = new Set();
      this.placedBones = new Set();
      this.skeletonSolved = false;
    }
    this.renderAll();
    this.saveProgress();
    this.showToast(
      this.lang === 'uz' ? 'Joriy zona qaytadan boshlandi!' : 'Current zone restarted!'
    );
  }

  bindEvents() {
    document.getElementById('nav-left').onclick = () => {
      window.bioAudio.turn();
      this.currentWall = (this.currentWall + 3) % 4;
      this.renderWall();
      this.saveProgress();
    };

    document.getElementById('nav-right').onclick = () => {
      window.bioAudio.turn();
      this.currentWall = (this.currentWall + 1) % 4;
      this.renderWall();
      this.saveProgress();
    };

    let touchStartX = 0;
    const vp = document.getElementById('room-viewport');
    vp.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    vp.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(dx) > 55) {
        window.bioAudio.turn();
        this.currentWall = dx > 0 ? (this.currentWall + 3) % 4 : (this.currentWall + 1) % 4;
        this.renderWall();
        this.saveProgress();
      }
    }, { passive: true });

    document.getElementById('btn-lang').onclick = () => {
      window.bioAudio.click();
      this.lang = this.lang === 'uz' ? 'en' : 'uz';
      this.renderAll();
      this.saveProgress();
    };

    const sndBtn = document.getElementById('btn-sound');
    sndBtn.textContent = window.bioAudio.muted ? '🔇' : '🔊';
    sndBtn.onclick = (e) => {
      window.bioAudio.setMuted(!window.bioAudio.muted);
      e.currentTarget.textContent = window.bioAudio.muted ? '🔇' : '🔊';
      if (!window.bioAudio.muted) window.bioAudio.click();
    };

    document.getElementById('btn-reset').onclick = () => this.resetCurrentZone();

    document.getElementById('btn-home').onclick = () => {
      window.bioAudio.click();
      this.openZoneSelectorModal();
    };

    document.getElementById('btn-hint').onclick = () => {
      window.bioAudio.hint();
      this.openHintModal();
    };

    document.getElementById('zoom-close').onclick = () => this.closeModal('zoom-modal');
    document.getElementById('keypad-close').onclick = () => this.closeModal('keypad-modal');
    document.getElementById('hint-close').onclick = () => this.closeModal('hint-modal');

    document.getElementById('btn-next-level').onclick = () => {
      this.closeModal('win-modal');
      if (this.currentZoneIdx + 1 < this.data.zones.length) {
        this.switchZone(this.currentZoneIdx + 1);
        this.showToast(
          this.lang === 'uz'
            ? `${this.zone.title.uz} ochildi! Xona dizayni yangilandi.`
            : `${this.zone.title.en} unlocked! Room theme updated.`
        );
      } else {
        this.showToast(
          this.lang === 'uz'
            ? "8-zona ('Genetika laboratoriyasi — Mendel qonunlari') keyingi bosqichda qo'shiladi!"
            : 'Zone 8 (Genetics Lab — Mendel Laws) coming in the next build!'
        );
      }
    };
  }

  startTimer() {
    setInterval(() => {
      this.secondsElapsed++;
      const m = String(Math.floor(this.secondsElapsed / 60)).padStart(2, '0');
      const s = String(this.secondsElapsed % 60).padStart(2, '0');
      document.getElementById('hud-timer').textContent = `${m}:${s}`;
    }, 1000);
  }

  showToast(msg) {
    const box = document.getElementById('toast-box');
    box.textContent = msg;
    box.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => box.classList.add('hidden'), 3500);
  }

  closeModal(id) {
    window.bioAudio.close();
    document.getElementById(id).classList.add('hidden');
  }

  renderAll() {
    const ui = this.data.meta.ui;
    document.getElementById('lbl-home').textContent = ui.home[this.lang];
    document.getElementById('lbl-hint').textContent = ui.hint[this.lang];
    document.getElementById('inv-label').textContent = ui.inv[this.lang];
    document.getElementById('rotate-title').textContent = ui.rotateTitle[this.lang];
    document.getElementById('rotate-desc').textContent = ui.rotateDesc[this.lang];
    document.getElementById('hud-lang-label').textContent = this.lang === 'uz' ? "O'ZBEK" : 'ENGLISH';
    document.getElementById('hud-zone-title').textContent = this.zone.title[this.lang];
    document.getElementById('level-progress-text').textContent = this.zone.stageLabel[this.lang];
    document.getElementById('hud-coins').textContent = this.coins;

    this.renderInventory();
    this.renderWall();
  }

  openZoneSelectorModal() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Laboratoriya zonalarini tanlang' : 'Select Laboratory Zone';
    let html = '<div style="display:flex;flex-direction:column;gap:10px;">';
    this.data.zones.forEach((z, idx) => {
      const active = idx === this.currentZoneIdx;
      html += `
        <button class="primary-action-btn" data-zone-idx="${idx}" style="text-align:left;display:flex;justify-content:space-between;align-items:center;opacity:${active ? '1' : '0.88'};">
          <span>${z.title[this.lang]}</span>
          <span>${active ? '✓' : '➔'}</span>
        </button>`;
    });
    html += '</div>';
    document.getElementById('zoom-body').innerHTML = html;
    document.getElementById('zoom-footer').innerHTML = '';
    document.querySelectorAll('button[data-zone-idx]').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute('data-zone-idx'));
        this.closeModal('zoom-modal');
        this.switchZone(idx);
      };
    });
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  renderInventory() {
    const container = document.getElementById('inventory-slots');
    container.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const slot = document.createElement('div');
      slot.className = 'inv-slot';
      const itemId = this.inventory[i];
      if (itemId && this.itemsCatalog[itemId]) {
        const item = this.itemsCatalog[itemId];
        slot.classList.add('has-item');
        if (this.selectedItemId === itemId) slot.classList.add('selected');
        slot.innerHTML = `
          <div class="inv-item-icon">${item.icon}</div>
          <div class="inv-item-name">${item.name[this.lang]}</div>
        `;
        slot.onclick = () => this.onInventoryClick(itemId);
      }
      container.appendChild(slot);
    }
  }

  onInventoryClick(itemId) {
    window.bioAudio.click();
    if (
      this.selectedItemId &&
      this.selectedItemId !== itemId &&
      ((this.selectedItemId === 'pipette' && itemId === 'reagent') ||
       (this.selectedItemId === 'reagent' && itemId === 'pipette'))
    ) {
      this.inventory = this.inventory.filter(id => id !== 'pipette' && id !== 'reagent');
      this.inventory.push('indicator');
      this.selectedItemId = 'indicator';
      window.bioAudio.combine();
      this.renderInventory();
      this.saveProgress();
      this.showToast(
        this.lang === 'uz'
          ? 'Pipetka va reagent birlashtirildi: Tayyor indikator!'
          : 'Pipette and reagent combined: Indicator ready!'
      );
      return;
    }

    if (itemId === 'chargaff_note') {
      this.showToast(
        this.lang === 'uz'
          ? "Chargaff yozuvi: A = 30%, T = 30%, G = 20%, C = 20% (Kod: 3020)"
          : "Chargaff Note: A = 30%, T = 30%, G = 20%, C = 20% (Code: 3020)"
      );
    }

    this.selectedItemId = this.selectedItemId === itemId ? null : itemId;
    this.renderInventory();
  }

  renderWall() {
    const wall = this.zone.walls[this.currentWall];
    document.getElementById('wall-name').textContent = wall.name[this.lang];

    const imgEl = document.getElementById('wall-image');
    const canvasEl = document.getElementById('fallback-canvas');

    imgEl.onload = () => {
      imgEl.classList.remove('hidden');
      canvasEl.classList.add('hidden');
    };
    imgEl.onerror = () => {
      imgEl.classList.add('hidden');
      canvasEl.classList.remove('hidden');
      const ctx = canvasEl.getContext('2d');
      ctx.fillStyle = '#f7f1e3';
      ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);
    };
    imgEl.src = wall.image;

    const hsLayer = document.getElementById('hotspots-layer');
    hsLayer.innerHTML = '';

    wall.hotspots.forEach(hs => {
      if (hs.type === 'pickup' && this.collectedIds.has(hs.itemId)) return;
      const el = document.createElement('div');
      el.className = 'hotspot';
      el.style.left = hs.x + '%';
      el.style.top = hs.y + '%';
      el.style.width = hs.w + '%';
      el.style.height = hs.h + '%';
      el.title = hs.label ? hs.label[this.lang] : '';
      el.innerHTML = '<span class="hotspot-pulse"></span>';
      el.onclick = () => this.handleHotspotClick(hs);
      hsLayer.appendChild(el);
    });
  }

  handleHotspotClick(hs) {
    if (hs.type === 'pickup') {
      window.bioAudio.pickup();
      this.collectedIds.add(hs.itemId);
      this.inventory.push(hs.itemId);
      this.selectedItemId = hs.itemId;
      this.renderInventory();
      this.renderWall();
      this.saveProgress();
      const itemName = this.itemsCatalog[hs.itemId].name[this.lang];
      this.showToast(
        this.lang === 'uz' ? `Olindi: ${itemName}` : `Collected: ${itemName}`
      );
      return;
    }

    if (hs.type === 'keypad' || hs.type === 'door') {
      window.bioAudio.click();
      this.keypadTarget = 'door';
      this.openKeypad(this.zone.doorCode.length, this.zone.keypadMode || 'digits');
      return;
    }

    if (hs.type === 'safe_22') {
      window.bioAudio.click();
      if (this.chargaffSafeOpened) {
        this.showToast(
          this.lang === 'uz'
            ? "Seyf ochilgan: 'A = 30%' (Demak T=30%, G=20%, C=20% ➔ Eshik kodi: 3020)"
            : "Safe already opened: 'A = 30%' (So T=30%, G=20%, C=20% ➔ Door code: 3020)"
        );
      } else {
        this.keypadTarget = 'safe_22';
        this.openKeypad(2, 'digits');
      }
      return;
    }

    // Zone 1 modals
    if (hs.type === 'notebook') { window.bioAudio.click(); this.openNotebookZoom(); return; }
    if (hs.type === 'petri') { window.bioAudio.click(); this.openPetriZoom(); return; }
    if (hs.type === 'microscope') { window.bioAudio.click(); this.openMicroscopeZoom(); return; }

    // Zone 2 modals
    if (hs.type === 'dna_helix') { window.bioAudio.click(); this.openDnaHelixZoom(); return; }
    if (hs.type === 'dna_notes') { window.bioAudio.click(); this.openDnaNotesZoom(); return; }
    if (hs.type === 'replication') { window.bioAudio.click(); this.openReplicationZoom(); return; }

    // Zone 3 modals
    if (hs.type === 'ribosome_game') { window.bioAudio.click(); this.openRibosomeZoom(); return; }
    if (hs.type === 'codon_chart') { window.bioAudio.click(); this.openCodonChartZoom(); return; }

    // Zone 4 modals
    if (hs.type === 'equation_game') { window.bioAudio.click(); this.openPhotoEquationZoom(); return; }
    if (hs.type === 'photo_game') { window.bioAudio.click(); this.openPhotoChamberZoom(); return; }
    if (hs.type === 'photo_notes') { window.bioAudio.click(); this.openPhotoNotesZoom(); return; }
    if (hs.type === 'chroma_game') { window.bioAudio.click(); this.openChromaZoom(); return; }

    // Zone 5 modals
    if (hs.type === 'aquarium_game') { window.bioAudio.click(); this.openAquariumZoom(); return; }
    if (hs.type === 'aqua_notes') { window.bioAudio.click(); this.openAquaNotesZoom(); return; }
    if (hs.type === 'pyramid_zoom') { window.bioAudio.click(); this.openPyramidZoom(); return; }
    if (hs.type === 'box_0100') {
      window.bioAudio.click();
      if (this.aquaBoxOpened) {
        this.showToast(
          this.lang === 'uz'
            ? "Metall quti ochilgan: Gambuziya baliq kartasi inventarga olingan."
            : "Metal box already opened: Gambusia fish card collected."
        );
      } else {
        this.keypadTarget = 'box_0100';
        this.openKeypad(4, 'digits');
      }
      return;
    }
    if (hs.type === 'key_door') {
      window.bioAudio.click();
      if (this.selectedItemId === 'aqua_exit_key' || this.inventory.includes('aqua_exit_key')) {
        window.bioAudio.unlock();
        if (!this.inventory.includes('dna_fragment_5')) {
          this.inventory.push('dna_fragment_5');
          this.renderInventory();
        }
        this.triggerWin();
      } else {
        window.bioAudio.error();
        this.showToast(
          this.lang === 'uz'
            ? "Eshik kalit bilan qulflangan! Akvarium tubidagi kalitni olish uchun oziq zanjirini tiklang."
            : "Door is locked with a key! Restore the aquarium food chain to retrieve the key from the tank bottom."
        );
      }
      return;
    }

    // Zone 6 modals
    if (hs.type === 'mitosis_microscope') { window.bioAudio.click(); this.openMitosisMicroscopeZoom(); return; }
    if (hs.type === 'mitosis_sequencer') { window.bioAudio.click(); this.openMitosisSequencerZoom(); return; }
    if (hs.type === 'cyto_notes') { window.bioAudio.click(); this.openCytoNotesZoom(); return; }

    // Zone 7 modals & bone pickups
    if (hs.type === 'collect_axial') {
      window.bioAudio.pickup();
      ['skull', 'ribcage'].forEach(b => this.foundBones.add(b));
      if (!this.inventory.includes('skeleton_kit')) this.inventory.push('skeleton_kit');
      this.renderInventory();
      this.saveProgress();
      this.showToast(
        this.lang === 'uz'
          ? `Topildi: Kalla va ko'krak qafasi suyaklari! (${this.foundBones.size}/6 qism)`
          : `Collected: Skull & Ribcage models! (${this.foundBones.size}/6 parts)`
      );
      return;
    }
    if (hs.type === 'collect_limbs') {
      window.bioAudio.pickup();
      ['arms', 'pelvis', 'legs'].forEach(b => this.foundBones.add(b));
      if (!this.inventory.includes('skeleton_kit')) this.inventory.push('skeleton_kit');
      this.renderInventory();
      this.saveProgress();
      this.showToast(
        this.lang === 'uz'
          ? `Topildi: Qo'l, tos va oyoq suyaklari! (${this.foundBones.size}/6 qism)`
          : `Collected: Arm, Pelvis & Leg bones! (${this.foundBones.size}/6 parts)`
      );
      return;
    }
    if (hs.type === 'spine_zoom') {
      window.bioAudio.pickup();
      this.foundBones.add('spine');
      if (!this.inventory.includes('skeleton_kit')) this.inventory.push('skeleton_kit');
      this.renderInventory();
      this.saveProgress();
      this.openSpineZoom();
      return;
    }
    if (hs.type === 'skeleton_board') {
      window.bioAudio.click();
      this.openSkeletonBoardZoom();
      return;
    }

    if (hs.type === 'inspect') {
      window.bioAudio.click();
      this.showToast(hs.text[this.lang]);
    }
  }

  /* ==================== ZONE 1 PUZZLES ==================== */
  openNotebookZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Professor Genomning adras daftari' : "Professor Genome's Adras Notebook";

    document.getElementById('zoom-body').innerHTML = this.lang === 'uz'
      ? `<div class="zoom-visual-box" style="font-size:38px;">📓✨</div>
         <p class="zoom-desc"><strong>1-yozuv:</strong> “Chiqish eshigi kodi 3 ta raqamdan iborat:<br/>
         1-raqam — Indikator tomizilgan Petri idishidagi reaksiya raqami.<br/>
         2-raqam — Odamning bo'yin umurtqalari soni (<strong>7</strong>).<br/>
         3-raqam — Mikroskop ostidagi tayoqchasimon bakteriyalar soni.”</p>`
      : `<div class="zoom-visual-box" style="font-size:38px;">📓✨</div>
         <p class="zoom-desc"><strong>Note #1:</strong> “The exit door code has 3 digits:<br/>
         1st digit — Reaction number in the Petri dish with indicator.<br/>
         2nd digit — Number of human cervical vertebrae (<strong>7</strong>).<br/>
         3rd digit — Number of rod-shaped bacteria under the microscope.”</p>`;
    document.getElementById('zoom-footer').innerHTML = '';
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openPetriZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Petri idishi (Ozuqa muhiti)' : 'Petri Dish (Culture Medium)';

    const renderPetri = () => {
      if (this.petriTested) {
        document.getElementById('zoom-body').innerHTML = `
          <div class="zoom-visual-box">
            <div style="font-size:44px;">🧫🟢</div>
            <div style="font-size:24px;font-weight:800;color:var(--accent-dark);margin-top:6px;">[ 4 ]</div>
          </div>
          <p class="zoom-desc">${
            this.lang === 'uz'
              ? "Indikator muhitni zumrad-yashil rangga bo'yadi va <strong>4</strong> raqami namoyon bo'ldi!"
              : 'The indicator turned the medium emerald green, revealing digit <strong>4</strong>!'
          }</p>`;
        document.getElementById('zoom-footer').innerHTML = '';
      } else {
        const hasIndicator = this.inventory.includes('indicator');
        document.getElementById('zoom-body').innerHTML = `
          <div class="zoom-visual-box"><div style="font-size:44px;">🧫💧</div></div>
          <p class="zoom-desc">${
            this.lang === 'uz'
              ? 'Shaffof ozuqa muhiti. Aniq natija olish uchun tayyor indikator tomizish kerak.'
              : 'Clear nutrient medium. Apply the prepared indicator to reveal the reaction.'
          }</p>`;
        document.getElementById('zoom-footer').innerHTML = hasIndicator
          ? `<button id="btn-drop-ind" class="primary-action-btn">⚗️ ${
              this.lang === 'uz' ? 'Indikatorni tomizish' : 'Drop Indicator'
            }</button>`
          : `<small style="color:var(--text-sub);">${
              this.lang === 'uz'
                ? 'Avval pipetka va reagentni inventarda birlashtiring.'
                : 'Combine pipette and reagent in your inventory first.'
            }</small>`;

        const btn = document.getElementById('btn-drop-ind');
        if (btn) {
          btn.onclick = () => {
            window.bioAudio.combine();
            this.petriTested = true;
            this.saveProgress();
            renderPetri();
          };
        }
      }
    };
    renderPetri();
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openMicroscopeZoom() {
    window.bioAudio.scope();
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Optik mikroskop (Fokuslash)' : 'Optical Microscope (Focusing)';

    const initialFocus = this.microscopeFocused ? 75 : 20;
    document.getElementById('zoom-body').innerHTML = `
      <div class="zoom-visual-box">
        <div id="scope-lens" class="microscope-view" style="filter: blur(${this.microscopeFocused ? 0 : 7}px);">
          🦠 &nbsp; 🦠
        </div>
        <input id="scope-slider" class="focus-slider" type="range" min="0" max="100" value="${initialFocus}" />
      </div>
      <p id="scope-status" class="zoom-desc">${
        this.microscopeFocused
          ? (this.lang === 'uz'
              ? 'Fokus aniq! Koʻrinayotgan bakteriyalar soni: <strong>2 ta</strong>.'
              : 'Focused! Visible rod-shaped bacteria: <strong>2</strong>.')
          : (this.lang === 'uz'
              ? 'Tasvirni tiniqlashtirish uchun fokus dastagini suring.'
              : 'Slide the focus knob to sharpen the specimen.')
      }</p>`;
    document.getElementById('zoom-footer').innerHTML = '';

    const slider = document.getElementById('scope-slider');
    const lens = document.getElementById('scope-lens');
    const status = document.getElementById('scope-status');

    slider.oninput = () => {
      const val = Number(slider.value);
      const diff = Math.abs(val - 75);
      const blurPx = diff <= 6 ? 0 : Math.min(10, Math.round(diff / 5));
      lens.style.filter = `blur(${blurPx}px)`;
      if (blurPx === 0) {
        if (!this.microscopeFocused) {
          window.bioAudio.pickup();
          this.microscopeFocused = true;
          this.saveProgress();
        }
        status.innerHTML =
          this.lang === 'uz'
            ? 'Fokus aniq! Koʻrinayotgan bakteriyalar soni: <strong>2 ta</strong>.'
            : 'Focused! Visible rod-shaped bacteria: <strong>2</strong>.';
      }
    };

    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  /* ==================== ZONE 2 PUZZLES (DNA STRUCTURE) ==================== */
  openDnaNotesZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? "Chargaff qoidasi va vodorod bog'lari" : "Chargaff's Rule & Hydrogen Bonds";

    document.getElementById('zoom-body').innerHTML = this.lang === 'uz'
      ? `<div class="zoom-visual-box" style="font-size:34px;">🧬📐</div>
         <p class="zoom-desc"><strong>Professor Genom eslatmasi:</strong><br/>
         1) Komplementarlik: <strong>A = T</strong> (2 ta vodorod bog'i), <strong>G ≡ C</strong> (3 ta vodorod bog'i).<br/>
         2) 9 juftlikli DNK bo'lagidagi jami vodorod bog'lari soni 3-devordagi seyfni ochadi.<br/>
         3) Chiqish eshigi kodi: <strong>A%</strong> va <strong>G%</strong> ketma-ketligi.</p>`
      : `<div class="zoom-visual-box" style="font-size:34px;">🧬📐</div>
         <p class="zoom-desc"><strong>Professor Genome's Note:</strong><br/>
         1) Complementarity: <strong>A = T</strong> (2 hydrogen bonds), <strong>G ≡ C</strong> (3 hydrogen bonds).<br/>
         2) Total hydrogen bonds in the 9-pair DNA segment unlocks Wall 3's safe.<br/>
         3) Exit door code: <strong>A%</strong> followed by <strong>G%</strong>.</p>`;
    document.getElementById('zoom-footer').innerHTML = '';
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openDnaHelixZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? '3D DNK qoʻsh spiral modeli (9 juftlik)' : '3D DNA Double Helix Model (9 Pairs)';

    const compMap = { A: 'T', T: 'A', G: 'C', C: 'G' };
    const cycleOrder = ['A', 'T', 'G', 'C'];

    const renderHelix = () => {
      let colsHtml = '<div class="dna-strand-grid">';
      let totalBonds = 0;
      let allMatched = true;

      this.dnaTemplate.forEach((topBase, idx) => {
        const cur = this.dnaComplement[idx];
        const expected = compMap[topBase];
        const isMatch = cur === expected;
        if (!isMatch) allMatched = false;
        const bondCount = (topBase === 'A' || topBase === 'T') ? 2 : 3;
        if (isMatch) totalBonds += bondCount;

        colsHtml += `
          <div class="dna-pair-col">
            <div class="dna-base-top">${topBase}</div>
            <div class="dna-hbonds">${isMatch ? (bondCount === 2 ? '==' : '≡') : '·'}</div>
            <button class="dna-base-btn ${isMatch ? 'matched' : ''}" data-dna-idx="${idx}">${cur}</button>
          </div>`;
      });
      colsHtml += '</div>';

      if (allMatched && !this.dnaHelixSolved) {
        this.dnaHelixSolved = true;
        window.bioAudio.combine();
        this.saveProgress();
      }

      const statusMsg = allMatched
        ? (this.lang === 'uz'
            ? `Barcha 9 juftlik to'g'ri! Jami vodorod bog'lari: <strong>${totalBonds} ta</strong> (5×2 + 4×3 = 22). Endi 3-devordagi seyfga <strong>22</strong> kiriting!`
            : `All 9 pairs matched! Total hydrogen bonds: <strong>${totalBonds}</strong> (5×2 + 4×3 = 22). Enter <strong>22</strong> on Wall 3's safe!`)
        : (this.lang === 'uz'
            ? 'Pastki nukleotid tugmalarini bosib komplementar zanjirni tuzing (A–T, G–C).'
            : 'Tap the bottom nucleotide buttons to build the complementary strand (A–T, G–C).');

      document.getElementById('zoom-body').innerHTML = `
        <div class="zoom-visual-box">${colsHtml}</div>
        <p class="zoom-desc">${statusMsg}</p>`;
      document.getElementById('zoom-footer').innerHTML = '';

      document.querySelectorAll('button[data-dna-idx]').forEach(btn => {
        btn.onclick = () => {
          window.bioAudio.click();
          const i = Number(btn.getAttribute('data-dna-idx'));
          const curVal = this.dnaComplement[i];
          const nextIdx = curVal === '?' ? 0 : (cycleOrder.indexOf(curVal) + 1) % cycleOrder.length;
          this.dnaComplement[i] = cycleOrder[nextIdx];
          this.saveProgress();
          renderHelix();
        };
      });
    };

    renderHelix();
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openReplicationZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'DNK replikatsiyasi (Mini-oʻyin)' : 'DNA Replication (Mini-Game)';

    const renderRep = () => {
      if (this.replicationSolved) {
        document.getElementById('zoom-body').innerHTML = `
          <div class="zoom-visual-box"><div style="font-size:38px;">🧬 ➔ 🧬 + 🧬</div></div>
          <p class="zoom-desc">${
            this.lang === 'uz'
              ? "Yarim konservativ replikatsiya yakunlandi! Har bir yangi DNK molekulasida <strong>1 ta eski (ona)</strong> va <strong>1 ta yangi</strong> zanjir mavjud."
              : 'Semi-conservative replication complete! Each daughter DNA molecule consists of <strong>1 parental</strong> and <strong>1 newly synthesized</strong> strand.'
          }</p>`;
        document.getElementById('zoom-footer').innerHTML = '';
      } else {
        document.getElementById('zoom-body').innerHTML = `
          <div class="zoom-visual-box">
            <div style="font-size:34px;margin-bottom:8px;">🧬 ➔ ✂️</div>
            <p style="font-size:13px;font-weight:700;">${
              this.lang === 'uz'
                ? 'DNK ikki hissalanganda (yarim konservativ usulda) har bir qiz molekula qanday tuziladi?'
                : 'During semi-conservative DNA replication, how is each daughter molecule formed?'
            }</p>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
              <button class="key-btn" data-rep="wrong1" style="font-size:13px;">${
                this.lang === 'uz' ? 'Ikkala zanjir ham yangidan sintezlanadi' : 'Both strands are newly synthesized'
              }</button>
              <button class="key-btn" data-rep="correct" style="font-size:13px;">${
                this.lang === 'uz' ? '1 ta ona zanjir + 1 ta yangi zanjir' : '1 parental strand + 1 new strand'
              }</button>
            </div>
          </div>`;
        document.getElementById('zoom-footer').innerHTML = '';

        document.querySelectorAll('button[data-rep]').forEach(btn => {
          btn.onclick = () => {
            if (btn.getAttribute('data-rep') === 'correct') {
              window.bioAudio.unlock();
              this.replicationSolved = true;
              this.coins += 2;
              document.getElementById('hud-coins').textContent = this.coins;
              this.saveProgress();
              renderRep();
            } else {
              window.bioAudio.error();
              this.showToast(
                this.lang === 'uz'
                  ? "Noto'g'ri! Yarim konservativ mexanizmni eslang."
                  : 'Incorrect! Recall the semi-conservative mechanism.'
              );
            }
          };
        });
      }
    };

    renderRep();
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  /* ==================== ZONE 3 PUZZLES (PROTEIN BIOSYNTHESIS) ==================== */
  openCodonChartZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Genetik kodon jadvali (iRNK → Aminokislota)' : 'Genetic Codon Chart (mRNA → Amino Acid)';

    document.getElementById('zoom-body').innerHTML = `
      <div class="zoom-visual-box">
        <p style="font-weight:700;font-size:13px;margin-bottom:8px;">${
          this.lang === 'uz'
            ? 'Transkripsiya qoidasi: DNK (A, T, G, C) ➔ iRNK (U, A, C, G)'
            : 'Transcription Rule: DNA (A, T, G, C) ➔ mRNA (U, A, C, G)'
        }</p>
        <div class="codon-table-ref">
          <span class="codon-badge">GGU = Gly (<strong>G</strong>)</span>
          <span class="codon-badge">GAA = Glu (<strong>E</strong>)</span>
          <span class="codon-badge">AAU = Asn (<strong>N</strong>)</span>
          <span class="codon-badge">AUG = Met (<strong>M</strong>)</span>
          <span class="codon-badge">UUU = Phe (<strong>F</strong>)</span>
          <span class="codon-badge">CCC = Pro (<strong>P</strong>)</span>
        </div>
      </div>
      <p class="zoom-desc">${
        this.lang === 'uz'
          ? '2-devordagi Ribosoma konveyerida DNK matritsadan iRNK hosil qiling va mos aminokislota harflarini tanlang.'
          : 'On Wall 2’s Ribosome Conveyor, transcribe the DNA template into mRNA and select the matching amino acid letters.'
      }</p>`;
    document.getElementById('zoom-footer').innerHTML = '';
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openRibosomeZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Ribosoma konveyeri: Oqsil biosintezi' : 'Ribosome Conveyor: Protein Synthesis';

    const expectedAA = ['G', 'E', 'N', 'E'];
    const aaOptions = ['G', 'E', 'N', 'M', 'P'];

    const renderRibosome = () => {
      let cardsHtml = '<div class="codon-grid">';
      let allRight = true;

      this.dnaTriplets.forEach((dnaTrip, idx) => {
        const mrna = this.mrnaCodons[idx];
        const curAA = this.selectedAminoAcids[idx];
        const isOk = curAA === expectedAA[idx];
        if (!isOk) allRight = false;

        cardsHtml += `
          <div class="codon-card">
            <div class="codon-dna">DNK: 3'-${dnaTrip}</div>
            <div class="codon-mrna">iRNK: ${mrna}</div>
            <button class="codon-aa-btn ${isOk ? 'matched' : ''}" data-aa-idx="${idx}">${curAA}</button>
          </div>`;
      });
      cardsHtml += '</div>';

      if (allRight && !this.ribosomeSolved) {
        this.ribosomeSolved = true;
        window.bioAudio.combine();
        this.saveProgress();
      }

      const desc = allRight
        ? (this.lang === 'uz'
            ? "Polipeptid zanjiri tayyor: <strong>G - E - N - E</strong>! Endi 1-devordagi harfli qulfga <strong>GENE</strong> so'zini kiriting."
            : "Polypeptide chain assembled: <strong>G - E - N - E</strong>! Enter <strong>GENE</strong> on Wall 1's letter keypad.")
        : (this.lang === 'uz'
            ? "Har bir iRNK kodoni (GGU, GAA, AAU, GAA) uchun mos aminokislota harfini bosing (jadval devorda)."
            : 'Tap each button to assign the matching single-letter amino acid for each mRNA codon (see wall chart).');

      document.getElementById('zoom-body').innerHTML = `
        <div class="zoom-visual-box">${cardsHtml}</div>
        <p class="zoom-desc">${desc}</p>`;
      document.getElementById('zoom-footer').innerHTML = '';

      document.querySelectorAll('button[data-aa-idx]').forEach(btn => {
        btn.onclick = () => {
          window.bioAudio.click();
          const i = Number(btn.getAttribute('data-aa-idx'));
          const cur = this.selectedAminoAcids[i];
          const next = cur === '?' ? 0 : (aaOptions.indexOf(cur) + 1) % aaOptions.length;
          this.selectedAminoAcids[i] = aaOptions[next];
          this.saveProgress();
          renderRibosome();
        };
      });
    };

    renderRibosome();
    document.getElementById('zoom-modal').classList.remove('hidden');
  }


  /* ==================== ZONE 4 PUZZLES (PHOTOSYNTHESIS) ==================== */
  openPhotoNotesZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Oranjereya kuzatuv daftari' : 'Greenhouse Field Notebook';

    document.getElementById('zoom-body').innerHTML = this.lang === 'uz'
      ? `<div class="zoom-visual-box" style="font-size:34px;">🌿☀️</div>
         <p class="zoom-desc"><strong>Professor Genom eslatmasi:</strong><br/>
         1) Fotosintez tenglamasi: chap va o'ng tomondagi C, H, O atomlari sonini tenglashtiring.<br/>
         2) Yorug'lik va CO₂ darajasi optimal (70% atrofida) bo'lganda daqiqada <strong>20 ta O₂ pufakchasi</strong> ajraladi.<br/>
         3) Chiqish eshigi kodi — tenglamadagi 4 ta koeffitsiyent ketma-ketligi.</p>`
      : `<div class="zoom-visual-box" style="font-size:34px;">🌿☀️</div>
         <p class="zoom-desc"><strong>Professor Genome's Note:</strong><br/>
         1) Photosynthesis equation: balance the number of C, H, and O atoms on both sides.<br/>
         2) When light and CO₂ reach optimal levels (~70%), <strong>20 O₂ bubbles/min</strong> are released.<br/>
         3) Exit door code — the sequence of the 4 balanced coefficients.</p>`;
    document.getElementById('zoom-footer').innerHTML = '';
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openPhotoEquationZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Fotosintez tenglamasini tenglashtirish' : 'Balance the Photosynthesis Equation';

    const target = [6, 6, 1, 6];
    const formulas = ['CO₂  +', 'H₂O  ➔', 'C₆H₁₂O₆  +', 'O₂'];
    const cycle = [1, 2, 4, 6];

    const renderEq = () => {
      const isBalanced = this.photoCoeffs.every((v, i) => v === target[i]);
      if (isBalanced && !this.photoEqSolved) {
        this.photoEqSolved = true;
        window.bioAudio.combine();
        this.saveProgress();
      }

      let rowHtml = '<div class="eq-balance-row">';
      this.photoCoeffs.forEach((val, idx) => {
        const ok = val === target[idx];
        rowHtml += `
          <button class="eq-coeff-btn ${ok ? 'matched' : ''}" data-eq-idx="${idx}">${val}</button>
          <span>${formulas[idx]}</span>`;
      });
      rowHtml += '</div>';

      const desc = isBalanced
        ? (this.lang === 'uz'
            ? "Tenglama to'liq tenglashdi: <strong>6CO₂ + 6H₂O → 1C₆H₁₂O₆ + 6O₂</strong>! Chiqish eshigi kodi: <strong>6616</strong>."
            : "Equation balanced: <strong>6CO₂ + 6H₂O → 1C₆H₁₂O₆ + 6O₂</strong>! Exit door code: <strong>6616</strong>.")
        : (this.lang === 'uz'
            ? 'Koeffitsiyent tugmalarini bosib har ikki tomondagi atomlar sonini tenglashtiring.'
            : 'Tap the coefficient buttons to equalize atoms on both sides.');

      document.getElementById('zoom-body').innerHTML = `
        <div class="zoom-visual-box">${rowHtml}</div>
        <p class="zoom-desc">${desc}</p>`;
      document.getElementById('zoom-footer').innerHTML = '';

      document.querySelectorAll('button[data-eq-idx]').forEach(btn => {
        btn.onclick = () => {
          window.bioAudio.click();
          const i = Number(btn.getAttribute('data-eq-idx'));
          const next = cycle[(cycle.indexOf(this.photoCoeffs[i]) + 1) % cycle.length];
          this.photoCoeffs[i] = next;
          this.saveProgress();
          renderEq();
        };
      });
    };

    renderEq();
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openPhotoChamberZoom() {
    window.bioAudio.bubbles();
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? "Yorug'lik va CO₂ boshqaruvi (20 pufakcha)" : 'Light & CO₂ Regulator (20 Bubbles/min)';

    const calcBubbles = (l, c) => {
      const limiting = Math.min(l, c);
      if (l > 85) return Math.max(8, Math.round(limiting * 0.22)); // photoinhibition at excessive light
      return Math.round((limiting / 70) * 20);
    };

    document.getElementById('zoom-body').innerHTML = `
      <div class="zoom-visual-box">
        <div style="font-size:32px;margin-bottom:6px;">🫧 <span id="bubble-count">${calcBubbles(this.lightLevel, this.co2Level)}</span> / min</div>
        <div style="margin:8px 0;">
          <label style="font-size:12px;font-weight:700;">☀️ ${this.lang === 'uz' ? "Yorug'lik intensivligi" : 'Light Intensity'}: <span id="lbl-light">${this.lightLevel}%</span></label><br/>
          <input id="slider-light" class="focus-slider" type="range" min="10" max="100" step="5" value="${this.lightLevel}" />
        </div>
        <div style="margin:8px 0;">
          <label style="font-size:12px;font-weight:700;">💨 ${this.lang === 'uz' ? 'CO₂ konsentratsiyasi' : 'CO₂ Concentration'}: <span id="lbl-co2">${this.co2Level}%</span></label><br/>
          <input id="slider-co2" class="focus-slider" type="range" min="10" max="100" step="5" value="${this.co2Level}" />
        </div>
      </div>
      <p id="chamber-status" class="zoom-desc">${
        this.bubblesSolved
          ? (this.lang === 'uz'
              ? 'Optimal muvozanat topildi: daqiqada aniq <strong>20 ta O₂ pufakchasi</strong> chiqmoqda!'
              : 'Optimal balance achieved: releasing exactly <strong>20 O₂ bubbles/min</strong>!')
          : (this.lang === 'uz'
              ? "Daqiqada aniq 20 ta O₂ pufakchasi chiqishi uchun yorug'lik va CO₂ ni sozlang."
              : 'Adjust light and CO₂ to achieve exactly 20 O₂ bubbles per minute.')
      }</p>`;
    document.getElementById('zoom-footer').innerHTML = '';

    const sLight = document.getElementById('slider-light');
    const sCo2 = document.getElementById('slider-co2');
    const bCount = document.getElementById('bubble-count');
    const status = document.getElementById('chamber-status');

    const updateChamber = () => {
      this.lightLevel = Number(sLight.value);
      this.co2Level = Number(sCo2.value);
      document.getElementById('lbl-light').textContent = `${this.lightLevel}%`;
      document.getElementById('lbl-co2').textContent = `${this.co2Level}%`;
      const bubbles = calcBubbles(this.lightLevel, this.co2Level);
      bCount.textContent = bubbles;
      if (bubbles === 20) {
        if (!this.bubblesSolved) {
          window.bioAudio.pickup();
          this.bubblesSolved = true;
          this.coins += 2;
          document.getElementById('hud-coins').textContent = this.coins;
        }
        status.innerHTML =
          this.lang === 'uz'
            ? 'Optimal muvozanat topildi: daqiqada aniq <strong>20 ta O₂ pufakchasi</strong> chiqmoqda!'
            : 'Optimal balance achieved: releasing exactly <strong>20 O₂ bubbles/min</strong>!';
      }
      this.saveProgress();
    };

    sLight.oninput = updateChamber;
    sCo2.oninput = updateChamber;
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openChromaZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Barg pigmentlari xromatografiyasi' : 'Leaf Pigment Chromatography';

    const correctSeq = ['karotin', 'ksantofill', 'xlorofill_a', 'xlorofill_b'];
    const labels = {
      karotin: { uz: '1. Karotin (toʻq sariq)', en: '1. Carotene (orange)', bg: '#ffedd5' },
      ksantofill: { uz: '2. Ksantofill (sariq)', en: '2. Xanthophyll (yellow)', bg: '#fef9c3' },
      xlorofill_a: { uz: '3. Xlorofill a (koʻk-yashil)', en: '3. Chlorophyll a (blue-green)', bg: '#ccfbf1' },
      xlorofill_b: { uz: '4. Xlorofill b (sargʻish-yashil)', en: '4. Chlorophyll b (yellow-green)', bg: '#dcfce7' }
    };

    const renderChroma = () => {
      const ok = this.pigmentOrder.every((p, i) => p === correctSeq[i]);
      if (ok && !this.chromaSolved) {
        this.chromaSolved = true;
        window.bioAudio.combine();
        this.coins += 2;
        document.getElementById('hud-coins').textContent = this.coins;
        this.saveProgress();
      }

      let stripHtml = '<div class="chroma-strip">';
      this.pigmentOrder.forEach((pKey, idx) => {
        stripHtml += `
          <button class="chroma-band-btn" data-pig-idx="${idx}" style="background:${labels[pKey].bg};">
            <span>${labels[pKey][this.lang]}</span>
            <span>⇅</span>
          </button>`;
      });
      stripHtml += '</div>';

      const desc = ok
        ? (this.lang === 'uz'
            ? "Pigment qatlamlari yuqoridan pastga to'g'ri joylashdi! +2 🧬 tanga qo'shildi."
            : 'Pigment bands arranged accurately from top to bottom! +2 🧬 coins earned.')
        : (this.lang === 'uz'
            ? "Xromatografiya qog'ozida pigmentlarni yuqoridan pastga to'g'ri tartibda joylashtirish uchun qatorni bosing."
            : 'Tap any band to swap it downward and arrange pigments from top to bottom.');

      document.getElementById('zoom-body').innerHTML = `
        <div class="zoom-visual-box">${stripHtml}</div>
        <p class="zoom-desc">${desc}</p>`;
      document.getElementById('zoom-footer').innerHTML = '';

      document.querySelectorAll('button[data-pig-idx]').forEach(btn => {
        btn.onclick = () => {
          window.bioAudio.click();
          const i = Number(btn.getAttribute('data-pig-idx'));
          const next = (i + 1) % this.pigmentOrder.length;
          const tmp = this.pigmentOrder[i];
          this.pigmentOrder[i] = this.pigmentOrder[next];
          this.pigmentOrder[next] = tmp;
          this.saveProgress();
          renderChroma();
        };
      });
    };

    renderChroma();
    document.getElementById('zoom-modal').classList.remove('hidden');
  }


  /* ==================== ZONE 5 PUZZLES (AQUARIUM FOOD CHAIN) ==================== */
  openAquaNotesZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Ekologiya kuzatuv daftari' : 'Ecology Field Notebook';

    document.getElementById('zoom-body').innerHTML = this.lang === 'uz'
      ? `<div class="zoom-visual-box" style="font-size:34px;">🐟🌿</div>
         <p class="zoom-desc"><strong>Professor Genom eslatmasi:</strong><br/>
         1) Akvariumdagi 4 bosqichli oziq zanjiri: <strong>Elodeya → Dafniya → [ ? ] → Cho'rtan baliq</strong>.<br/>
         2) Uchinchi pog'onadagi mayda baliq (Gambuziya) 3-devordagi metall qutida saqlanmoqda.<br/>
         3) Quti kodi — energiya piramidasining 3-pog'onasidagi energiya miqdori (kJ, 4 xonali).</p>`
      : `<div class="zoom-visual-box" style="font-size:34px;">🐟🌿</div>
         <p class="zoom-desc"><strong>Professor Genome's Note:</strong><br/>
         1) 4-tier food chain in the aquarium: <strong>Elodea → Daphnia → [ ? ] → Pike</strong>.<br/>
         2) The 3rd-tier small fish (Gambusia) is kept inside Wall 3's locked metal box.<br/>
         3) Box code — the energy value (in kJ, 4 digits) at the 3rd level of the energy pyramid.</p>`;
    document.getElementById('zoom-footer').innerHTML = '';
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openPyramidZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? '10% Energiya piramidasi' : '10% Ecological Energy Pyramid';

    document.getElementById('zoom-body').innerHTML = `
      <div class="zoom-visual-box" style="font-size:13px;font-weight:700;line-height:1.8;">
        <div style="background:#bae6fd;padding:4px 10px;border-radius:8px;width:46%;margin:4px auto;">4. Cho'rtan (Pike): <strong>10 kJ</strong></div>
        <div style="background:#7dd3fc;padding:4px 10px;border-radius:8px;width:62%;margin:4px auto;">3. Mayda baliq (Gambusia): <strong>? kJ</strong></div>
        <div style="background:#38bdf8;color:#fff;padding:4px 10px;border-radius:8px;width:78%;margin:4px auto;">2. Dafniya (Daphnia): <strong>1 000 kJ</strong></div>
        <div style="background:#0284c7;color:#fff;padding:4px 10px;border-radius:8px;width:94%;margin:4px auto;">1. Ishlab chiqaruvchi (Elodea): <strong>10 000 kJ</strong></div>
      </div>
      <p class="zoom-desc">${
        this.lang === 'uz'
          ? "10% qoidasi: har bir keyingi bosqichga energiyaning 10 foizi (o'ndan bir qismi) o'tadi. 3-bosqich qiymatini 4 xonali ko'rinishda qutiga kiriting."
          : '10% rule: each trophic level retains 10% (one-tenth) of the previous level’s energy. Enter the 3rd level value as 4 digits on the metal box.'
      }</p>`;
    document.getElementById('zoom-footer').innerHTML = '';
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openAquariumZoom() {
    window.bioAudio.bubbles();
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Markaziy akvarium: Oziq zanjiri' : 'Central Aquarium: Food Chain';

    const renderAqua = () => {
      const hasFish = this.inventory.includes('gambusia_card');
      const thirdSlotHtml = this.aquariumRestored
        ? `<div class="trophic-slot active-slot">
             <div style="font-size:26px;">🐟</div>
             <strong>${this.lang === 'uz' ? 'Gambuziya' : 'Gambusia'}</strong>
             <div class="trophic-energy">100 kJ</div>
           </div>`
        : `<div id="slot-gambusia" class="trophic-slot missing-slot">
             <div style="font-size:26px;">❓</div>
             <strong>${this.lang === 'uz' ? "Bo'sh o'rin" : 'Empty Slot'}</strong>
             <div class="trophic-energy">100 kJ</div>
           </div>`;

      document.getElementById('zoom-body').innerHTML = `
        <div class="zoom-visual-box">
          <div class="trophic-chain">
            <div class="trophic-slot active-slot">
              <div style="font-size:26px;">🌿</div>
              <strong>${this.lang === 'uz' ? 'Elodeya' : 'Elodea'}</strong>
              <div class="trophic-energy">10 000 kJ</div>
            </div>
            <div class="trophic-slot active-slot">
              <div style="font-size:26px;">🦐</div>
              <strong>${this.lang === 'uz' ? 'Dafniya' : 'Daphnia'}</strong>
              <div class="trophic-energy">1 000 kJ</div>
            </div>
            ${thirdSlotHtml}
            <div class="trophic-slot active-slot">
              <div style="font-size:26px;">🦈</div>
              <strong>${this.lang === 'uz' ? "Cho'rtan" : 'Pike'}</strong>
              <div class="trophic-energy">10 kJ</div>
            </div>
          </div>
        </div>
        <p class="zoom-desc">${
          this.aquariumRestored
            ? (this.lang === 'uz'
                ? "Oziq zanjiri to'liq tiklandi! Suv tiniqlashdi va akvarium tubidan <strong>🗝️ Akvarium kaliti</strong> inventarga olindi."
                : 'Food chain restored! The water cleared and <strong>🗝️ Aquarium Key</strong> was collected from the tank bottom.')
            : (this.lang === 'uz'
                ? "Zanjir uzilgan! 3-devordagi metall qutidan (kod: 0100) Gambuziya kartasini olib, bo'sh o'ringa joylashtiring."
                : 'The chain is broken! Unlock Wall 3’s metal box (code: 0100) to get the Gambusia card and place it in the empty slot.')
        }</p>`;

      document.getElementById('zoom-footer').innerHTML = (!this.aquariumRestored && hasFish)
        ? `<button id="btn-place-fish" class="primary-action-btn">🐟 ${
            this.lang === 'uz' ? 'Gambuziyani akvariumga qoʻyish' : 'Place Gambusia in Aquarium'
          }</button>`
        : '';

      const placeBtn = document.getElementById('btn-place-fish');
      if (placeBtn) {
        placeBtn.onclick = () => {
          window.bioAudio.unlock();
          this.aquariumRestored = true;
          this.inventory = this.inventory.filter(x => x !== 'gambusia_card');
          if (!this.inventory.includes('aqua_exit_key')) {
            this.inventory.push('aqua_exit_key');
            this.selectedItemId = 'aqua_exit_key';
          }
          this.renderInventory();
          this.saveProgress();
          renderAqua();
        };
      }
    };

    renderAqua();
    document.getElementById('zoom-modal').classList.remove('hidden');
  }


  /* ==================== ZONE 6 PUZZLES (MITOSIS & CYTOLOGY) ==================== */
  openCytoNotesZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Sitologiya kuzatuv daftari' : 'Cytology Field Notebook';

    document.getElementById('zoom-body').innerHTML = this.lang === 'uz'
      ? `<div class="zoom-visual-box" style="font-size:34px;">🔬🧬</div>
         <p class="zoom-desc"><strong>Professor Genom eslatmasi:</strong><br/>
         1) Mikroskop yonida 4 ta bo'yalgan hujayra preparati bor. Har birini fokuslab, qaysi mitoz bosqichi ekanini va shisha raqamini aniqlang.<br/>
         2) Bosqichlarni to'g'ri xronologik tartibda joylashtiring: <strong>Profaza → Metafaza → Anafaza → Telofaza</strong>.<br/>
         3) Shu tartibdagi shisha raqamlari 4 xonali chiqish kodini beradi.</p>`
      : `<div class="zoom-visual-box" style="font-size:34px;">🔬🧬</div>
         <p class="zoom-desc"><strong>Professor Genome's Note:</strong><br/>
         1) There are 4 stained cell slides by the microscope. Focus each slide to identify its mitosis phase and glass slide number.<br/>
         2) Arrange the phases in chronological order: <strong>Prophase → Metaphase → Anaphase → Telophase</strong>.<br/>
         3) Reading the slide numbers in that exact sequence gives the 4-digit exit code.</p>`;
    document.getElementById('zoom-footer').innerHTML = '';
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openMitosisMicroscopeZoom() {
    window.bioAudio.scope();
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Tadqiqot mikroskopi: 4 ta preparat' : 'Research Microscope: 4 Specimen Slides';

    const slidesData = [
      {
        num: 4,
        targetFocus: 70,
        visual: '🧬⬅️ &nbsp; ➡️🧬',
        phaseUz: 'Anafaza (xromatidalar qutblarga tortilmoqda)',
        phaseEn: 'Anaphase (chromatids separating to poles)'
      },
      {
        num: 1,
        targetFocus: 55,
        visual: '🧬|🧬|🧬',
        phaseUz: 'Metafaza (xromosomalar ekvatorda saf tortgan)',
        phaseEn: 'Metaphase (chromosomes aligned at equator)'
      },
      {
        num: 8,
        targetFocus: 80,
        visual: '(🧬) &nbsp; (🧬)',
        phaseUz: 'Telofaza (ikkita yangi yadro shakllanmoqda)',
        phaseEn: 'Telophase (two daughter nuclei forming)'
      },
      {
        num: 6,
        targetFocus: 45,
        visual: '🌀🧬🌀',
        phaseUz: 'Profaza (xromosomalar spirallashib koʻrinmoqda)',
        phaseEn: 'Prophase (chromosomes condensing in nucleus)'
      }
    ];

    const renderSlide = () => {
      const idx = this.activeSlideIdx;
      const s = slidesData[idx];
      const curVal = this.slideFocusValues[idx];
      const diff = Math.abs(curVal - s.targetFocus);
      const isFocused = diff <= 6 || this.slideFocusedFlags[idx];
      if (isFocused && !this.slideFocusedFlags[idx]) {
        this.slideFocusedFlags[idx] = true;
        window.bioAudio.pickup();
        this.saveProgress();
      }
      const blurPx = isFocused ? 0 : Math.min(10, Math.round(diff / 5));

      let tabsHtml = '<div class="slide-tabs">';
      slidesData.forEach((sl, i) => {
        const lbl = this.lang === 'uz' ? `Preparat ${i + 1}` : `Slide ${i + 1}`;
        tabsHtml += `<button class="slide-tab-btn ${i === idx ? 'active' : ''}" data-sl-idx="${i}">${lbl}</button>`;
      });
      tabsHtml += '</div>';

      const statusHtml = isFocused
        ? (this.lang === 'uz'
            ? `Shisha raqami: <strong>№${s.num}</strong> — <strong>${s.phaseUz}</strong>.`
            : `Slide number: <strong>#${s.num}</strong> — <strong>${s.phaseEn}</strong>.`)
        : (this.lang === 'uz'
            ? 'Fokus dastagini surib hujayra xromosomalarini tiniqlashtiring.'
            : 'Slide the focus knob to bring the chromosomes into sharp focus.');

      document.getElementById('zoom-body').innerHTML = `
        ${tabsHtml}
        <div class="zoom-visual-box">
          <div id="cyto-lens" class="microscope-view" style="filter:blur(${blurPx}px);font-size:24px;">${s.visual}</div>
          <input id="cyto-slider" class="focus-slider" type="range" min="10" max="100" value="${curVal}" />
        </div>
        <p id="cyto-status" class="zoom-desc">${statusHtml}</p>`;
      document.getElementById('zoom-footer').innerHTML = '';

      document.querySelectorAll('button[data-sl-idx]').forEach(btn => {
        btn.onclick = () => {
          window.bioAudio.click();
          this.activeSlideIdx = Number(btn.getAttribute('data-sl-idx'));
          renderSlide();
        };
      });

      const slider = document.getElementById('cyto-slider');
      slider.oninput = () => {
        this.slideFocusValues[idx] = Number(slider.value);
        this.slideFocusedFlags[idx] = false;
        renderSlide();
      };
    };

    renderSlide();
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openMitosisSequencerZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Mitoz bosqichlarini tartiblash' : 'Order the Mitosis Phases';

    const correctOrder = ['prophase', 'metaphase', 'anaphase', 'telophase'];
    const phaseInfo = {
      prophase: { uz: 'Profaza', en: 'Prophase', num: 6 },
      metaphase: { uz: 'Metafaza', en: 'Metaphase', num: 1 },
      anaphase: { uz: 'Anafaza', en: 'Anaphase', num: 4 },
      telophase: { uz: 'Telofaza', en: 'Telophase', num: 8 }
    };

    const renderSeq = () => {
      const isRight = this.mitosisSequence.every((p, i) => p === correctOrder[i]);
      if (isRight && !this.mitosisSolved) {
        this.mitosisSolved = true;
        window.bioAudio.combine();
        this.saveProgress();
      }

      let gridHtml = '<div class="mitosis-order-grid">';
      this.mitosisSequence.forEach((pKey, idx) => {
        const info = phaseInfo[pKey];
        gridHtml += `
          <div class="mitosis-phase-card">
            <div style="font-size:11px;font-weight:700;color:var(--text-sub);">${idx + 1}-bosqich</div>
            <button class="mitosis-phase-btn" data-mit-idx="${idx}">${info[this.lang]}</button>
            <div style="font-size:12px;font-weight:800;margin-top:4px;color:var(--frame-deep);">№ ${info.num}</div>
          </div>`;
      });
      gridHtml += '</div>';

      const desc = isRight
        ? (this.lang === 'uz'
            ? "Mitoz bosqichlari to'g'ri tartiblandi! Shisha raqamlari kodi: <strong>6148</strong>. Uni 1-devordagi eshik qulfiga kiriting."
            : "Mitosis phases ordered accurately! Glass slide code: <strong>6148</strong>. Enter it on Wall 1's exit door keypad.")
        : (this.lang === 'uz'
            ? 'Bosqich tugmalarini bosib ularni 1-dan 4-gacha toʻgʻri mitoz ketma-ketligiga keltiring.'
            : 'Tap the phase buttons to swap them into the correct 1-to-4 mitotic sequence.');

      document.getElementById('zoom-body').innerHTML = `
        <div class="zoom-visual-box">${gridHtml}</div>
        <p class="zoom-desc">${desc}</p>`;
      document.getElementById('zoom-footer').innerHTML = '';

      document.querySelectorAll('button[data-mit-idx]').forEach(btn => {
        btn.onclick = () => {
          window.bioAudio.click();
          const i = Number(btn.getAttribute('data-mit-idx'));
          const next = (i + 1) % this.mitosisSequence.length;
          const tmp = this.mitosisSequence[i];
          this.mitosisSequence[i] = this.mitosisSequence[next];
          this.mitosisSequence[next] = tmp;
          this.saveProgress();
          renderSeq();
        };
      });
    };

    renderSeq();
    document.getElementById('zoom-modal').classList.remove('hidden');
  }


  /* ==================== ZONE 7 PUZZLES (HUMAN SKELETON) ==================== */
  openSpineZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? "Odam umurtqa pog'onasi modeli" : 'Human Vertebral Column Model';

    document.getElementById('zoom-body').innerHTML = `
      <div class="zoom-visual-box">
        <div style="font-size:34px;margin-bottom:6px;">🦴📏</div>
        <div class="spine-regions">
          <div class="spine-box">
            <div style="font-size:11px;font-weight:700;">${this.lang === 'uz' ? "Bo'yin" : 'Cervical'}</div>
            <div style="font-size:22px;font-weight:800;color:var(--accent-dark);">7</div>
          </div>
          <div class="spine-box">
            <div style="font-size:11px;font-weight:700;">${this.lang === 'uz' ? "Ko'krak" : 'Thoracic'}</div>
            <div style="font-size:22px;font-weight:800;color:var(--accent-dark);">12</div>
          </div>
          <div class="spine-box">
            <div style="font-size:11px;font-weight:700;">${this.lang === 'uz' ? 'Bel' : 'Lumbar'}</div>
            <div style="font-size:22px;font-weight:800;color:var(--accent-dark);">5</div>
          </div>
        </div>
      </div>
      <p class="zoom-desc">${
        this.lang === 'uz'
          ? "Umurtqa pog'onasi modeli inventarga qo'shildi (${this.foundBones.size}/6 qism). Harakatchan umurtqalar soni: <strong>7 - 12 - 5</strong> (kod: <strong>7125</strong>)."
          : "Vertebral column added to your skeleton kit (${this.foundBones.size}/6 parts). Movable vertebrae count: <strong>7 - 12 - 5</strong> (code: <strong>7125</strong>)."
      }</p>`;
    document.getElementById('zoom-footer').innerHTML = '';
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  openSkeletonBoardZoom() {
    document.getElementById('zoom-title').textContent =
      this.lang === 'uz' ? 'Odam skeletini yigʻish doskasi (6 qism)' : 'Human Skeleton Assembly Board (6 Parts)';

    const parts = [
      { id: 'skull', group: 'axial', icon: '💀', uz: '1. Kalla suyagi', en: '1. Skull' },
      { id: 'spine', group: 'axial', icon: '🦴', uz: "2. Umurtqa pog'onasi", en: '2. Vertebral Column' },
      { id: 'ribcage', group: 'axial', icon: '🫁', uz: "3. Ko'krak qafasi", en: '3. Ribcage' },
      { id: 'arms', group: 'limb', icon: '💪', uz: "4. Yelka va qo'llar", en: '4. Shoulder & Arms' },
      { id: 'pelvis', group: 'limb', icon: '🩻', uz: '5. Tos suyaklari', en: '5. Pelvic Girdle' },
      { id: 'legs', group: 'limb', icon: '🦵', uz: '6. Oyoq skeleti', en: '6. Lower Limbs' }
    ];

    const renderBoard = () => {
      const axialDone = ['skull', 'spine', 'ribcage'].every(id => this.placedBones.has(id));
      const allDone = parts.every(p => this.placedBones.has(p.id));
      if (allDone && !this.skeletonSolved) {
        this.skeletonSolved = true;
        window.bioAudio.unlock();
        this.saveProgress();
      }

      let gridHtml = '<div class="skeleton-grid">';
      parts.forEach(p => {
        const isFound = this.foundBones.has(p.id);
        const isPlaced = this.placedBones.has(p.id);
        const statusTxt = isPlaced
          ? (this.lang === 'uz' ? "✓ O'rnatildi" : '✓ Placed')
          : isFound
            ? (this.lang === 'uz' ? '+ Joylashtirish' : '+ Place')
            : (this.lang === 'uz' ? 'Topilmagan' : 'Not found');

        gridHtml += `
          <div class="skel-part-card ${isPlaced ? 'placed' : ''}" data-bone-id="${p.id}" style="opacity:${isFound ? '1' : '0.55'};">
            <div style="font-size:24px;">${p.icon}</div>
            <strong>${p[this.lang]}</strong>
            <div style="font-size:10px;margin-top:3px;color:var(--accent-dark);font-weight:700;">${statusTxt}</div>
          </div>`;
      });
      gridHtml += '</div>';

      const desc = allDone
        ? (this.lang === 'uz'
            ? "Odam skeleti to'liq yig'ildi! Umurtqa pog'onasi bo'limlari (bo'yin 7, ko'krak 12, bel 5) bo'yicha eshik kodi: <strong>7125</strong>."
            : "Human skeleton fully assembled! From the spine regions (7 cervical, 12 thoracic, 5 lumbar), the exit code is: <strong>7125</strong>.")
        : (this.lang === 'uz'
            ? `Topilgan qismlar: ${this.foundBones.size}/6. Avval o'q skeletni (kalla, umurtqa, ko'krak qafasi), so'ng qo'l-oyoq suyaklarini bosing.`
            : `Parts found: ${this.foundBones.size}/6. Place the axial skeleton (skull, spine, ribcage) first, then the limbs.`);

      document.getElementById('zoom-body').innerHTML = `
        <div class="zoom-visual-box">${gridHtml}</div>
        <p class="zoom-desc">${desc}</p>`;
      document.getElementById('zoom-footer').innerHTML = '';

      document.querySelectorAll('.skel-part-card').forEach(card => {
        card.onclick = () => {
          const bId = card.getAttribute('data-bone-id');
          if (!this.foundBones.has(bId)) {
            window.bioAudio.error();
            this.showToast(
              this.lang === 'uz'
                ? "Bu suyak hali topilmagan! 2-, 3- va 4-devordagi shkaflarni tekshiring."
                : "Bone not found yet! Search the cabinets on Walls 2, 3, and 4."
            );
            return;
          }
          if (this.placedBones.has(bId)) return;
          const partObj = parts.find(x => x.id === bId);
          if (partObj.group === 'limb' && !axialDone) {
            window.bioAudio.error();
            this.showToast(
              this.lang === 'uz'
                ? "Avval o'q skelet qismlarini (kalla, umurtqa, ko'krak qafasi) joylashtiring!"
                : "Assemble the axial skeleton (skull, spine, ribcage) first!"
            );
            return;
          }
          window.bioAudio.pickup();
          this.placedBones.add(bId);
          this.saveProgress();
          renderBoard();
        };
      });
    };

    renderBoard();
    document.getElementById('zoom-modal').classList.remove('hidden');
  }

  /* ==================== KEYPAD (DIGITS & LETTERS) & HINTS ==================== */
  openKeypad(len = 3, mode = 'digits') {
    this.keypadInput = '';
    this.expectedCodeLen = len;
    this.keypadMode = mode;

    const grid = document.getElementById('keypad-grid');
    const keys = mode === 'letters'
      ? ['A','E','G','M','N','P','R','T','U','C','S','OK']
      : ['1','2','3','4','5','6','7','8','9','C','0','OK'];

    grid.innerHTML = '';
    keys.forEach(k => {
      const btn = document.createElement('button');
      btn.className = 'key-btn';
      if (k === 'OK') btn.classList.add('ok-btn');
      if (k === 'C') btn.classList.add('clr-btn');
      btn.textContent = k;
      btn.onclick = () => this.onKeyPress(k);
      grid.appendChild(btn);
    });

    this.updateKeypadDisplay();
    if (this.keypadTarget === 'safe_22') {
      document.getElementById('keypad-title').textContent =
        this.lang === 'uz' ? "Vodorod bog'lari soni (Seyf)" : 'Hydrogen Bonds Count (Safe)';
    } else if (this.keypadTarget === 'box_0100') {
      document.getElementById('keypad-title').textContent =
        this.lang === 'uz' ? 'Metall quti kodi (3-pogʻona kJ)' : 'Metal Box Code (3rd Tier kJ)';
    } else {
      document.getElementById('keypad-title').textContent =
        this.lang === 'uz' ? 'Chiqish eshigi kodi' : 'Exit Door Code';
    }
    document.getElementById('keypad-modal').classList.remove('hidden');
  }

  updateKeypadDisplay() {
    const len = this.expectedCodeLen || this.zone.doorCode.length;
    const padded = this.keypadInput.padEnd(len, '_').split('').join(' ');
    document.getElementById('keypad-display').textContent = padded;
  }

  onKeyPress(k) {
    const maxLen = this.expectedCodeLen || this.zone.doorCode.length;
    if (k === 'C') {
      window.bioAudio.click();
      this.keypadInput = '';
      this.updateKeypadDisplay();
      return;
    }
    if (k === 'OK') {
      if (this.keypadTarget === 'box_0100') {
        if (this.keypadInput === '0100') {
          window.bioAudio.unlock();
          this.aquaBoxOpened = true;
          if (!this.inventory.includes('gambusia_card')) {
            this.inventory.push('gambusia_card');
            this.selectedItemId = 'gambusia_card';
          }
          this.renderInventory();
          this.saveProgress();
          this.closeModal('keypad-modal');
          this.showToast(
            this.lang === 'uz'
              ? "Quti ochildi! 🐟 Gambuziya baliq kartasi inventarga qo'shildi."
              : "Box unlocked! 🐟 Gambusia fish card added to inventory."
          );
        } else {
          window.bioAudio.error();
          this.keypadInput = '';
          this.updateKeypadDisplay();
          this.showToast(
            this.lang === 'uz'
              ? "Noto'g'ri kod! 4-devordagi 10% energiya piramidasining 3-pog'onasini tekshiring (0100)."
              : "Incorrect code! Check the 3rd level of the 10% energy pyramid on Wall 4 (0100)."
          );
        }
        return;
      }
      if (this.keypadTarget === 'safe_22') {
        if (this.keypadInput === '22') {
          window.bioAudio.unlock();
          this.chargaffSafeOpened = true;
          if (!this.inventory.includes('chargaff_note')) this.inventory.push('chargaff_note');
          this.renderInventory();
          this.saveProgress();
          this.closeModal('keypad-modal');
          this.showToast(
            this.lang === 'uz'
              ? "Seyf ochildi! Yozuv topildi: 'A = 30%' (Chargaff qoidasi: T=30%, G=20%, C=20%)"
              : "Safe unlocked! Note found: 'A = 30%' (Chargaff's rule: T=30%, G=20%, C=20%)"
          );
        } else {
          window.bioAudio.error();
          this.keypadInput = '';
          this.updateKeypadDisplay();
          this.showToast(
            this.lang === 'uz'
              ? "Noto'g'ri! 2-devordagi 9 juftlik DNK vodorod bog'larini sanang (A=T 2, G≡C 3)."
              : 'Incorrect! Count the hydrogen bonds in the 9-pair DNA on Wall 2 (A=T 2, G≡C 3).'
          );
        }
        return;
      }

      if (this.keypadInput === this.zone.doorCode) {
        window.bioAudio.unlock();
        const fragId = `dna_fragment_${this.zone.id}`;
        if (this.itemsCatalog[fragId] && !this.inventory.includes(fragId)) {
          this.inventory.push(fragId);
          this.renderInventory();
        }
        this.closeModal('keypad-modal');
        this.triggerWin();
      } else {
        window.bioAudio.error();
        this.wrongCodeAttempts++;
        this.keypadInput = '';
        this.updateKeypadDisplay();
        this.showToast(
          this.lang === 'uz'
            ? "Kod noto'g'ri! Eslatmalarni tekshiring."
            : 'Incorrect code! Check the clues.'
        );
      }
      return;
    }
    if (this.keypadInput.length < maxLen) {
      window.bioAudio.key(k);
      this.keypadInput += k;
      this.updateKeypadDisplay();
    }
  }

  openHintModal() {
    document.getElementById('hint-modal-title').textContent =
      this.lang === 'uz' ? 'Professor Genom eslatmasi' : "Professor Genome's Note";
    const body = document.getElementById('hint-body');
    body.innerHTML = '';
    this.zone.hints.forEach((h, idx) => {
      const card = document.createElement('div');
      card.className = 'hint-tier-card';
      const unlocked = h.cost === 0 || this.hintsUsed > idx;
      const tierLabel = this.lang === 'uz' ? `${idx + 1}-daraja` : `Tier ${idx + 1}`;
      const freeLabel = this.lang === 'uz' ? 'Bepul' : 'Free';
      card.innerHTML = `
        <div class="hint-tier-header">
          <span>${tierLabel}</span>
          <span>${h.cost === 0 ? freeLabel : h.cost + ' 🧬'}</span>
        </div>
        <div>${unlocked ? h.text[this.lang] : `<button class="primary-action-btn" data-idx="${idx}">${
          this.lang === 'uz' ? "Ko'rish" : 'Reveal'
        }</button>`}</div>
      `;
      body.appendChild(card);
    });

    body.querySelectorAll('button[data-idx]').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute('data-idx'));
        const cost = this.zone.hints[idx].cost;
        if (this.coins >= cost) {
          this.coins -= cost;
          window.bioAudio.coin();
          this.hintsUsed = Math.max(this.hintsUsed, idx + 1);
          document.getElementById('hud-coins').textContent = this.coins;
          this.saveProgress();
          this.openHintModal();
        } else {
          this.showToast(
            this.lang === 'uz' ? 'DNK-tangalar yetarli emas!' : 'Not enough DNA coins!'
          );
        }
      };
    });

    document.getElementById('hint-modal').classList.remove('hidden');
  }

  triggerWin() {
    window.bioAudio.win();
    let stars = 3;
    if (this.hintsUsed > 0) stars--;
    if (this.wrongCodeAttempts > 0) stars--;
    stars = Math.max(1, stars);

    this.coins += 5;
    document.getElementById('hud-coins').textContent = this.coins;
    this.saveProgress();

    document.querySelector('.win-badge').textContent =
      this.lang === 'uz' ? `✨ ${this.zone.id}-ZONA YAKUNLANDI ✨` : `✨ ZONE ${this.zone.id} COMPLETED ✨`;
    document.getElementById('win-title').textContent =
      this.lang === 'uz' ? 'Laboratoriya eshigi ochildi!' : 'Laboratory Door Unlocked!';
    document.getElementById('win-stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('dyk-header').textContent = this.data.meta.ui.dyk[this.lang];
    document.getElementById('dyk-text').textContent = this.zone.didYouKnow[this.lang];
    document.getElementById('btn-next-level').textContent = this.data.meta.ui.next[this.lang];
    document.getElementById('win-modal').classList.remove('hidden');
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.gameEngine = new BioEscapeEngine();
  window.gameEngine.init();
});
