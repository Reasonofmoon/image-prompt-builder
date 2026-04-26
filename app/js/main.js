// js/main.js

const SLOTS = [
    { id: "purpose", label: "Purpose", placeholder: "e.g., Cinematic movie poster for marketing" },
    { id: "brief", label: "Core brief", placeholder: "e.g., A rainy Seoul street at night with a red umbrella" },
    { id: "required", label: "Required elements", placeholder: "e.g., Neon signs, puddles, single figure holding umbrella" },
    { id: "context", label: "Context / environment", placeholder: "e.g., Cyberpunk near-future, dense city, midnight" },
    { id: "style", label: "Style / rendering", placeholder: "e.g., 35mm film still, photorealistic, anamorphic lens" },
    { id: "composition", label: "Composition / framing", placeholder: "e.g., Low angle wide shot, subject centered" },
    { id: "lighting", label: "Light / material / color", placeholder: "e.g., High contrast, cyan and neon pink lighting, wet asphalt reflections" },
    { id: "layout", label: "Layout / spatial relationships", placeholder: "e.g., Negative space at the top for title text" },
    { id: "text", label: "Text rules", placeholder: "e.g., No text in image" },
    { id: "constraints", label: "Constraints / bans / fixed details", placeholder: "e.g., no watermark, no extra people, no plastic skin", default: "no watermark, no unwanted logo, no extra text unless requested" },
    { id: "output", label: "Output", placeholder: "e.g., 1536x1024, high quality, cinematic aspect ratio" }
];

// Playbook Templates
const TEMPLATES = {
    custom: {},
    cinematic: {
        purpose: "Cinematic movie poster",
        style: "35mm film still, anamorphic lens, shallow depth of field, photorealistic",
        text: "No text in image",
        constraints: "no watermark, no extra people, no plastic skin, no airbrushing"
    },
    product: {
        purpose: "Catalog product shot",
        style: "Studio lighting, macro lens, commercial photography",
        composition: "Product isolated in center, hero angle",
        lighting: "Softbox lighting, clean reflections, neutral background",
        constraints: "no watermark, brand-safe, clean edges"
    },
    ui: {
        purpose: "UI Mockup for mobile app",
        style: "Clean vector style, flat design, modern SaaS aesthetic",
        layout: "Screen hierarchy, readable modules, balanced negative space",
        constraints: "no decorative clutter, no watermarks, realistic UI patterns"
    },
    infographic: {
        purpose: "Educational infographic",
        style: "Simplified vector illustrations, clear visual hierarchy",
        layout: "Labeled modules, arrows for reading order, balanced spacing",
        text: "Legible sans-serif font for labels",
        constraints: "no decorative clutter, accurate proportions"
    }
};

// DOM Elements
const slotsContainer = document.getElementById('slots-container');
const promptOutput = document.getElementById('prompt-output');
const playbookList = document.getElementById('playbook-list');
const btnClear = document.getElementById('btn-clear');
const btnCopy = document.getElementById('btn-copy');

// Size Checker Elements
const inputSize = document.getElementById('input-size');
const btnCheckSize = document.getElementById('btn-check-size');
const sizeStatus = document.getElementById('size-status');
const validationList = document.getElementById('validation-list');

// Initialize Slots
function initSlots() {
    slotsContainer.innerHTML = '';
    SLOTS.forEach(slot => {
        const card = document.createElement('div');
        card.className = 'slot-card';
        card.innerHTML = `
            <div class="slot-header">
                <label for="slot-${slot.id}">${slot.label}</label>
                <span class="slot-id">[${slot.label}]</span>
            </div>
            <textarea 
                id="slot-${slot.id}" 
                class="slot-input" 
                placeholder="${slot.placeholder}"
                rows="1"
                data-id="${slot.id}"
            ></textarea>
        `;
        slotsContainer.appendChild(card);

        const textarea = card.querySelector('textarea');
        if (slot.default) {
            textarea.value = slot.default;
        }

        // Auto-resize textarea
        textarea.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = (this.scrollHeight) + 'px';
            updatePrompt();
        });
    });
    updatePrompt();
}

// Generate the final prompt string
function updatePrompt() {
    let finalPrompt = [];
    SLOTS.forEach(slot => {
        const val = document.getElementById(`slot-${slot.id}`).value.trim();
        if (val) {
            finalPrompt.push(`[${slot.label}] ${val}`);
        }
    });
    promptOutput.value = finalPrompt.join('\n\n');
}

// Apply Template
function applyTemplate(templateKey) {
    // Clear all first
    document.querySelectorAll('.slot-input').forEach(el => el.value = '');
    
    // Apply template values
    const tpl = TEMPLATES[templateKey];
    if (tpl) {
        Object.keys(tpl).forEach(key => {
            const el = document.getElementById(`slot-${key}`);
            if (el) el.value = tpl[key];
            
            // Trigger auto-resize
            if(el) {
                el.style.height = 'auto';
                el.style.height = (el.scrollHeight) + 'px';
            }
        });
    }

    // Apply defaults for constraints if empty
    const constraintsEl = document.getElementById('slot-constraints');
    if (!constraintsEl.value) {
        constraintsEl.value = SLOTS.find(s => s.id === 'constraints').default;
    }

    updatePrompt();
}

// Event Listeners
playbookList.addEventListener('click', (e) => {
    const item = e.target.closest('.template-item');
    if (!item) return;

    document.querySelectorAll('.template-item').forEach(i => i.classList.remove('active'));
    item.classList.add('active');

    const templateKey = item.dataset.template;
    applyTemplate(templateKey);
});

btnClear.addEventListener('click', () => {
    document.querySelectorAll('.template-item').forEach(i => i.classList.remove('active'));
    document.querySelector('[data-template="custom"]').classList.add('active');
    
    document.querySelectorAll('.slot-input').forEach(el => {
        el.value = '';
        el.style.height = 'auto';
    });
    updatePrompt();
});

btnCopy.addEventListener('click', () => {
    promptOutput.select();
    document.execCommand('copy');
    
    const orig = btnCopy.textContent;
    btnCopy.textContent = '✓';
    setTimeout(() => btnCopy.textContent = orig, 1000);
});

// Size Validation Logic (Ported from compose_prompt.py)
btnCheckSize.addEventListener('click', () => {
    const sizeStr = inputSize.value.trim().toLowerCase();
    const match = sizeStr.match(/^(\d+)x(\d+)$/);
    
    validationList.innerHTML = '';
    sizeStatus.className = 'status-badge';
    
    if (!match) {
        sizeStatus.textContent = 'Invalid Format';
        sizeStatus.classList.add('err');
        return;
    }

    const w = parseInt(match[1]);
    const h = parseInt(match[2]);
    const pixels = w * h;
    const longEdge = Math.max(w, h);
    const shortEdge = Math.min(w, h);

    const checks = {
        mult16: (w % 16 === 0) && (h % 16 === 0),
        maxEdge: longEdge < 3840,
        aspect: (longEdge / shortEdge) <= 3,
        pixelsRange: pixels >= 655360 && pixels <= 8294400
    };

    const ok = checks.mult16 && checks.maxEdge && checks.aspect && checks.pixelsRange;
    
    sizeStatus.textContent = ok ? 'Valid Size' : 'Invalid Size';
    sizeStatus.classList.add(ok ? 'ok' : 'err');

    const warnings = [];
    if (!checks.mult16) warnings.push("Edges should be multiples of 16.");
    if (!checks.aspect) warnings.push("Aspect ratio > 3:1 is not recommended.");
    if (!checks.pixelsRange) warnings.push(`Pixels (${pixels}) out of valid range (655k - 8.2M).`);
    if (longEdge >= 3840) {
        warnings.push("Max edge must be < 3840px; round down UHD targets.");
    }
    if (pixels > 3686400) {
        warnings.push("Above 2K (2560x1440), results are experimental and variable.");
    }

    warnings.forEach(warn => {
        const li = document.createElement('li');
        li.className = 'validation-item';
        li.textContent = warn;
        validationList.appendChild(li);
    });
});

// Modal Logic
const modalReverse = document.getElementById('modal-reverse');
document.getElementById('btn-reverse').addEventListener('click', () => {
    modalReverse.classList.remove('hidden');
});
document.querySelector('.btn-close-modal').addEventListener('click', () => {
    modalReverse.classList.add('hidden');
});

// Reverse Prompting Mock Logic
const uploadArea = document.getElementById('upload-area');
const fileUpload = document.getElementById('file-upload');

uploadArea.addEventListener('click', () => fileUpload.click());

fileUpload.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        uploadArea.innerHTML = '<div class="loader"></div><p>Analyzing image with Vision Model...</p>';
        
        setTimeout(() => {
            document.querySelectorAll('.template-item').forEach(i => i.classList.remove('active'));
            document.querySelector('[data-template="custom"]').classList.add('active');
            
            // Clear existing
            document.querySelectorAll('.slot-input').forEach(el => el.value = '');

            document.getElementById('slot-purpose').value = 'Extracted: Cyberpunk cityscape';
            document.getElementById('slot-brief').value = 'A glowing neon sign reflecting on a wet street';
            document.getElementById('slot-lighting').value = 'High contrast, neon blues and pinks';
            document.getElementById('slot-style').value = '35mm film still, photorealistic';
            document.getElementById('slot-constraints').value = SLOTS.find(s => s.id === 'constraints').default;
            
            document.querySelectorAll('.slot-input').forEach(el => {
                if (el.value) {
                    el.style.height = 'auto';
                    el.style.height = (el.scrollHeight) + 'px';
                }
            });
            updatePrompt();
            
            modalReverse.classList.add('hidden');
            uploadArea.innerHTML = '<p>Drag & Drop an image here or click to browse</p><input type="file" id="file-upload" accept="image/*" hidden>';
            
            // re-attach event listener to the recreated input
            document.getElementById('file-upload').addEventListener('change', arguments.callee);
        }, 2000);
    }
});

// Initialize
initSlots();
document.getElementById('btn-check-size').click(); // trigger initial check
