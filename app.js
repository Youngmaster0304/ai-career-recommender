// Default dataset in CSV format
const DEFAULT_CSV = `Role,Skills
DevOps,"Python, Cloud, Automation, CI/CD, Docker, Kubernetes, Terraform, Linux"
Cloud Engineer,"Cloud, AWS, Azure, Networking, Security, Infrastructure, Python"
Systems Administrator,"Automation, Linux, Networking, Bash, Active Directory, PowerShell, Windows"
Data Scientist,"Python, Machine Learning, Statistics, Data Analysis, SQL, R, Pandas, Visualization"
Frontend Developer,"HTML, CSS, JavaScript, React, TypeScript, UI/UX, Web Design, Tailwind"
Backend Developer,"Python, Node.js, Java, SQL, Databases, APIs, Docker, Git, REST"
Full Stack Developer,"JavaScript, React, Node.js, SQL, HTML, CSS, APIs, Git, Web Development"
Cybersecurity Analyst,"Security, Networking, Linux, Cryptography, Firewalls, Threat Hunting, Penetration Testing"
Mobile Developer,"Swift, Kotlin, Flutter, Mobile, Dart, iOS, Android, APIs"
AI Engineer,"Python, Machine Learning, Deep Learning, PyTorch, NLP, TensorFlow, Neural Networks"`;

// Python code for display
const PYTHON_CODE = `import csv
import math
import sys

def load_dataset(filepath):
    roles = []
    original_skills = {}
    try:
        with open(filepath, mode='r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for row in reader:
                role_name = row['Role'].strip()
                skills_list = [s.strip() for s in row['Skills'].split(',')]
                normalized_list = []
                for s in skills_list:
                    norm = s.lower()
                    normalized_list.append(norm)
                    original_skills[norm] = s
                roles.append({'role': role_name, 'skills': normalized_list})
    except FileNotFoundError:
        print(f"Error: The dataset file '{filepath}' was not found.")
        sys.exit(1)
    return roles, original_skills

def calculate_vocabulary(roles):
    vocab = set()
    for r in roles:
        vocab.update(r['skills'])
    return sorted(list(vocab))

def calculate_idf(roles, vocab):
    total_docs = len(roles)
    idf = {}
    for skill in vocab:
        docs_with_skill = sum(1 for r in roles if skill in r['skills'])
        idf[skill] = math.log(total_docs / docs_with_skill)
    return idf

def compute_tf_idf_vectors(roles, vocab, idf):
    role_vectors = {}
    for r in roles:
        role_name = r['role']
        skills_set = set(r['skills'])
        num_skills = len(r['skills'])
        vector = {}
        for skill in vocab:
            if skill in skills_set:
                tf = 1.0 / num_skills
                vector[skill] = tf * idf[skill]
            else:
                vector[skill] = 0.0
        role_vectors[role_name] = vector
    return role_vectors

def calculate_cosine_similarity(query_vector, doc_vector):
    dot_product = sum(query_vector.get(s, 0.0) * doc_vector.get(s, 0.0) for s in query_vector)
    query_mag = math.sqrt(sum(val ** 2 for val in query_vector.values()))
    doc_mag = math.sqrt(sum(val ** 2 for val in doc_vector.values()))
    if query_mag == 0.0 or doc_mag == 0.0:
        return 0.0
    return dot_product / (query_mag * doc_mag)

def recommend_careers(user_skills, roles, vocab, idf, role_vectors):
    normalized_input = [s.strip().lower() for s in user_skills if s.strip()]
    if not normalized_input:
        return [], {}
    
    num_query_skills = len(normalized_input)
    query_vector = {skill: 0.0 for skill in vocab}
    for skill in normalized_input:
        if skill in vocab:
            tf = normalized_input.count(skill) / num_query_skills
            query_vector[skill] = tf * idf[skill]
            
    scores = {}
    for r in roles:
        role_name = r['role']
        doc_vector = role_vectors[role_name]
        scores[role_name] = calculate_cosine_similarity(query_vector, doc_vector)
        
    sorted_recommendations = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    return sorted_recommendations[:3]`;

// State variables
let currentCSV = DEFAULT_CSV;
let rolesDataset = []; // [{role: 'DevOps', skills: ['python', ...]}]
let vocabulary = []; // ['python', 'cloud', ...]
let skillOriginalNames = {}; // {'python': 'Python'}
let idfWeights = {}; // {'python': 0.8}
let roleVectors = {}; // {'DevOps': {'python': 0.1, ...}}
let selectedSkills = []; // ['python', 'cloud']

// Animation state for the polar chart
let targetAngles = [0, 0, 0];
let targetLengths = [0, 0, 0];
let currentAngles = [0, 0, 0];
let currentLengths = [0, 0, 0];
let animationFrameId = null;

// DOM Elements
const skillInput = document.getElementById('skill-input');
const addSkillBtn = document.getElementById('add-skill-btn');
const clearProfileBtn = document.getElementById('clear-profile-btn');
const selectedSkillsContainer = document.getElementById('selected-skills-container');
const presetSkillsContainer = document.getElementById('preset-skills-container');
const terminalBody = document.getElementById('terminal-body');
const csvTextarea = document.getElementById('csv-textarea');
const saveCsvBtn = document.getElementById('save-csv-btn');
const resetCsvBtn = document.getElementById('reset-csv-btn');
const copyCodeBtn = document.getElementById('copy-code-btn');
const pythonCodeContent = document.getElementById('python-code-content');

// Stats Elements
const statsCareers = document.getElementById('stats-careers');
const statsSkills = document.getElementById('stats-skills');
const statsFreqSkill = document.getElementById('stats-freq-skill');

// Tab Button & Panes
const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-content');

// Pipeline steps
const normalizedSkillsDisplay = document.getElementById('normalized-skills-display');
const mathTableBody = document.getElementById('math-table-body');
const sortingLeaderboard = document.getElementById('sorting-leaderboard');
const podiumDisplay = document.getElementById('podium-display');

// Canvas
const canvas = document.getElementById('vector-canvas');
const ctx = canvas.getContext('2d');

// Legend labels
const legendMatch1Text = document.getElementById('legend-match-1-text');
const legendMatch1Angle = document.getElementById('legend-match-1-angle');
const legendMatch2Text = document.getElementById('legend-match-2-text');
const legendMatch2Angle = document.getElementById('legend-match-2-angle');
const legendMatch3Text = document.getElementById('legend-match-3-text');
const legendMatch3Angle = document.getElementById('legend-match-3-angle');

// 1. Initial Load & CSV Parser
function init() {
    csvTextarea.value = currentCSV;
    pythonCodeContent.textContent = PYTHON_CODE;
    
    // Setup tabs
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.add('hidden'));
            
            btn.classList.add('active');
            const targetPane = document.getElementById(btn.dataset.tab);
            targetPane.classList.remove('hidden');
        });
    });
    
    // Copy code button
    copyCodeBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(PYTHON_CODE).then(() => {
            const icon = copyCodeBtn.querySelector('i');
            icon.className = 'fa-solid fa-check';
            icon.style.color = 'var(--accent-green)';
            setTimeout(() => {
                icon.className = 'fa-regular fa-copy';
                icon.style.color = '';
            }, 2000);
        });
    });
    
    // Event listeners for inputs
    addSkillBtn.addEventListener('click', addCustomSkill);
    skillInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            addCustomSkill();
        }
    });
    
    clearProfileBtn.addEventListener('click', () => {
        selectedSkills = [];
        updateUI();
    });
    
    saveCsvBtn.addEventListener('click', () => {
        const text = csvTextarea.value.trim();
        if (!text) return;
        currentCSV = text;
        processDataset(currentCSV);
        selectedSkills = selectedSkills.filter(s => vocabulary.includes(s));
        updateUI();
        writeTerminalLine("Applied raw_skills.csv modifications. Recalculated TF-IDF vector space.", "terminal-text-cyan");
    });
    
    resetCsvBtn.addEventListener('click', () => {
        currentCSV = DEFAULT_CSV;
        csvTextarea.value = DEFAULT_CSV;
        processDataset(currentCSV);
        selectedSkills = [];
        updateUI();
        writeTerminalLine("Reset dataset to default config.", "terminal-text-yellow");
    });
    
    // Initialize dataset
    processDataset(currentCSV);
    updateUI();
    
    // Start drawing polar vector chart
    drawVectorChart();
}

function processDataset(csvText) {
    rolesDataset = [];
    skillOriginalNames = {};
    const vocabSet = new setHelper();
    
    const lines = csvText.split(/\r?\n/);
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        let inQuotes = false;
        let currentToken = '';
        const tokens = [];
        for (let j = 0; j < line.length; j++) {
            const char = line[j];
            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                tokens.push(currentToken.trim());
                currentToken = '';
            } else {
                currentToken += char;
            }
        }
        tokens.push(currentToken.trim());
        
        if (tokens.length >= 2) {
            const role = tokens[0].replace(/^"|"$/g, '').trim();
            const skillsRaw = tokens[1].replace(/^"|"$/g, '').trim();
            const skillsList = skillsRaw.split(',').map(s => s.trim()).filter(s => s.length > 0);
            
            const normalizedList = skillsList.map(s => {
                const norm = s.toLowerCase();
                skillOriginalNames[norm] = s;
                vocabSet.add(norm);
                return norm;
            });
            
            rolesDataset.push({
                role: role,
                skills: normalizedList
            });
        }
    }
    
    vocabulary = Array.from(vocabSet.values()).sort();
    
    // Calculate IDF
    const totalDocs = rolesDataset.length;
    idfWeights = {};
    vocabulary.forEach(skill => {
        const docsWithSkill = rolesDataset.filter(r => r.skills.includes(skill)).length;
        // Natural logarithm
        idfWeights[skill] = Math.log(totalDocs / docsWithSkill);
    });
    
    // Calculate TF-IDF vectors for all roles
    roleVectors = {};
    rolesDataset.forEach(r => {
        const numSkills = r.skills.length;
        const vector = {};
        vocabulary.forEach(skill => {
            if (r.skills.includes(skill)) {
                const tf = 1.0 / numSkills;
                vector[skill] = tf * idfWeights[skill];
            } else {
                vector[skill] = 0.0;
            }
        });
        roleVectors[r.role] = vector;
    });
    
    // Update Stats panel
    updateStats();
    
    // Re-render popular skills keyboard
    renderPresetSkillsCloud();
}

// Simple Helper class to emulate Set.values() array conversion for older standards
class setHelper {
    constructor() {
        this.items = {};
    }
    add(val) {
        this.items[val] = true;
    }
    values() {
        return Object.keys(this.items);
    }
}

function updateStats() {
    statsCareers.textContent = rolesDataset.length;
    statsSkills.textContent = vocabulary.length;
    
    // Find most frequent skill
    const skillCounts = {};
    rolesDataset.forEach(r => {
        r.skills.forEach(s => {
            skillCounts[s] = (skillCounts[s] || 0) + 1;
        });
    });
    
    let maxCount = 0;
    let maxSkill = 'None';
    Object.keys(skillCounts).forEach(s => {
        if (skillCounts[s] > maxCount) {
            maxCount = skillCounts[s];
            maxSkill = skillOriginalNames[s] || s;
        }
    });
    
    statsFreqSkill.textContent = `${maxSkill} (${maxCount} roles)`;
}

// 2. UI Renderers
function renderPresetSkillsCloud() {
    presetSkillsContainer.innerHTML = '';
    // Show first 24 popular skills in alphabetical order
    vocabulary.slice(0, 24).forEach(skill => {
        const displayName = skillOriginalNames[skill] || skill;
        const tag = document.createElement('span');
        tag.className = 'tag tag-interactive';
        tag.textContent = displayName;
        
        if (selectedSkills.includes(skill)) {
            tag.classList.add('selected');
        }
        
        tag.addEventListener('click', () => {
            toggleSkill(skill);
        });
        presetSkillsContainer.appendChild(tag);
    });
}

function toggleSkill(skill) {
    const idx = selectedSkills.indexOf(skill);
    if (idx > -1) {
        selectedSkills.splice(idx, 1);
    } else {
        selectedSkills.push(skill);
    }
    updateUI();
}

function addCustomSkill() {
    const value = skillInput.value.trim();
    if (!value) return;
    
    const norm = value.toLowerCase();
    // Add to mapping if not exists
    if (!skillOriginalNames[norm]) {
        skillOriginalNames[norm] = value;
    }
    
    if (!selectedSkills.includes(norm)) {
        selectedSkills.push(norm);
    }
    
    skillInput.value = '';
    updateUI();
}

function removeSelectedSkill(skill) {
    selectedSkills = selectedSkills.filter(s => s !== skill);
    updateUI();
}

// Write line into interactive terminal
function writeTerminalLine(text, className = '') {
    const line = document.createElement('div');
    line.className = `terminal-line ${className}`;
    line.innerHTML = text;
    terminalBody.appendChild(line);
    terminalBody.scrollTop = terminalBody.scrollHeight;
}

function clearTerminalSimulator() {
    terminalBody.innerHTML = '';
    const line = document.createElement('div');
    line.className = 'terminal-line';
    line.innerHTML = `<span class="prompt">$</span> python recommender.py`;
    terminalBody.appendChild(line);
}

// 3. Mathematical Recommendation Pipeline
function runRecommendationEngine() {
    if (selectedSkills.length === 0) {
        resetPipelineUI();
        clearTerminalSimulator();
        writeTerminalLine("==============================================================", "terminal-text-yellow");
        writeTerminalLine("🤖 Welcome to the AI Career Path Recommender (RoboRecommend) 🤖", "terminal-text-yellow");
        writeTerminalLine("==============================================================", "terminal-text-yellow");
        writeTerminalLine("Waiting for user profile initialization... Select at least 1 skill.", "terminal-text-muted");
        
        targetAngles = [0, 0, 0];
        targetLengths = [0, 0, 0];
        animateChart();
        return;
    }
    
    // Clear and print execution
    clearTerminalSimulator();
    writeTerminalLine(`Normalized inputs: [${selectedSkills.join(', ')}]`, "terminal-text-muted");
    writeTerminalLine("Running 4-step recommendation pipeline...", "terminal-text-green");
    
    // STEP 1: Ingestion
    // Show active user vector normalization
    normalizedSkillsDisplay.innerHTML = '';
    selectedSkills.forEach(s => {
        const isVocab = vocabulary.includes(s);
        const name = skillOriginalNames[s] || s;
        
        const pill = document.createElement('span');
        pill.className = `tag ${isVocab ? 'tag-selected' : ''}`;
        pill.style.background = isVocab ? 'rgba(0, 242, 254, 0.15)' : 'rgba(255, 95, 86, 0.15)';
        pill.style.borderColor = isVocab ? 'var(--accent-blue)' : 'var(--accent-red)';
        pill.style.color = isVocab ? 'var(--text-primary)' : '#ff5f56';
        pill.textContent = isVocab ? name : `${name} (out of vocab)`;
        normalizedSkillsDisplay.appendChild(pill);
    });
    document.getElementById('step-ingest').classList.add('active');
    
    // STEP 2: Scoring
    // Calculate user profile vector
    const numQueryTerms = selectedSkills.length;
    const queryVector = {};
    vocabulary.forEach(skill => {
        const count = selectedSkills.filter(s => s === skill).length;
        if (count > 0) {
            const tf = count / numQueryTerms;
            queryVector[skill] = tf * idfWeights[skill];
        } else {
            queryVector[skill] = 0.0;
        }
    });
    
    // Calculate cosine similarity for all roles
    const similarities = [];
    const auditData = {};
    
    rolesDataset.forEach(r => {
        const docVector = roleVectors[r.role];
        
        // Math components
        let dotProduct = 0.0;
        let querySumSq = 0.0;
        let docSumSq = 0.0;
        
        vocabulary.forEach(skill => {
            const qVal = queryVector[skill] || 0.0;
            const dVal = docVector[skill] || 0.0;
            dotProduct += qVal * dVal;
            querySumSq += qVal ** 2;
            docSumSq += dVal ** 2;
        });
        
        const queryMag = Math.sqrt(querySumSq);
        const docMag = Math.sqrt(docSumSq);
        
        const score = (queryMag === 0.0 || docMag === 0.0) ? 0.0 : dotProduct / (queryMag * docMag);
        
        similarities.push({
            role: r.role,
            score: score
        });
        
        // Save audit breakdown
        const overlap = selectedSkills.filter(s => r.skills.includes(s));
        const mathRows = [];
        overlap.forEach(s => {
            if (vocabulary.includes(s)) {
                const count = selectedSkills.filter(x => x === s).length;
                const qTf = count / numQueryTerms;
                const qTfidf = qTf * idfWeights[s];
                const dTf = 1.0 / r.skills.length;
                const dTfidf = dTf * idfWeights[s];
                
                mathRows.push({
                    skill: skillOriginalNames[s] || s,
                    idf: idfWeights[s],
                    queryTfidf: qTfidf,
                    roleTfidf: dTfidf
                });
            }
        });
        
        auditData[r.role] = {
            overlap: overlap,
            dotProduct: dotProduct,
            queryMag: queryMag,
            docMag: docMag,
            score: score,
            mathRows: mathRows
        };
    });
    
    // STEP 3: Sorting
    similarities.sort((a, b) => b.score - a.score);
    document.getElementById('step-score').classList.add('active');
    
    // Render Step 2 table using the top match
    const topMatchRole = similarities[0].role;
    const topMatchScore = similarities[0].score;
    const topAudit = auditData[topMatchRole];
    
    mathTableBody.innerHTML = '';
    if (topMatchScore > 0 && topAudit.mathRows.length > 0) {
        topAudit.mathRows.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.skill}</td>
                <td>${row.idf.toFixed(3)}</td>
                <td>${row.queryTfidf.toFixed(3)}</td>
                <td class="highlight">${row.roleTfidf.toFixed(3)}</td>
            `;
            mathTableBody.appendChild(tr);
        });
    } else {
        mathTableBody.innerHTML = `<tr><td colspan="4" style="text-align: center;" class="terminal-text-muted">No skill intersections with top match.</td></tr>`;
    }
    
    // Render Step 3 leaderboard list
    sortingLeaderboard.innerHTML = '';
    similarities.forEach(item => {
        const percent = (item.score * 100).toFixed(1);
        const div = document.createElement('div');
        div.className = 'leaderboard-item';
        div.innerHTML = `
            <span class="item-name" title="${item.role}">${item.role}</span>
            <div class="item-bar-container">
                <div class="item-bar" style="width: ${percent}%;"></div>
            </div>
            <span class="item-score">${percent}%</span>
        `;
        sortingLeaderboard.appendChild(div);
    });
    document.getElementById('step-sort').classList.add('active');
    
    // STEP 4: Filtering (Top 3)
    const top3 = similarities.slice(0, 3);
    document.getElementById('step-filter').classList.add('active');
    
    podiumDisplay.innerHTML = '';
    
    // Podium rendering positions: 2nd (left), 1st (center), 3rd (right)
    const podiumOrder = [
        { key: 'second', item: top3[1], rank: 2 },
        { key: 'first', item: top3[0], rank: 1 },
        { key: 'third', item: top3[2], rank: 3 }
    ];
    
    podiumOrder.forEach(pos => {
        const item = pos.item;
        const exists = item && item.score > 0;
        const scoreStr = exists ? `${(item.score * 100).toFixed(1)}%` : '--';
        const nameStr = exists ? item.role : 'None';
        
        const col = document.createElement('div');
        col.className = `podium-column ${pos.key}`;
        col.innerHTML = `
            <div class="podium-label" title="${nameStr}">${nameStr}</div>
            <div class="podium-card">
                <span>#${pos.rank}</span>
                <span class="podium-score">${scoreStr}</span>
            </div>
        `;
        podiumDisplay.appendChild(col);
    });
    
    // Write CLI terminal outputs
    writeTerminalLine("\n" + "=".repeat(50), "terminal-text-yellow");
    writeTerminalLine("🎯 TOP 3 CAREER RECOMMENDATIONS", "terminal-text-yellow");
    writeTerminalLine("=".repeat(50), "terminal-text-yellow");
    
    top3.forEach((item, index) => {
        const percent = (item.score * 100).toFixed(2);
        if (item.score > 0) {
            writeTerminalLine(`${index + 1}. ${item.role} - ${percent}% Match`, "terminal-text-green");
        } else {
            writeTerminalLine(`${index + 1}. [No Match] - 0.00%`, "terminal-text-muted");
        }
    });
    
    if (topMatchScore > 0) {
        writeTerminalLine("\n" + "-".repeat(50), "terminal-text-muted");
        writeTerminalLine(`🧮 MATH BREAKDOWN FOR TOP MATCH: ${topMatchRole}`, "terminal-text-cyan");
        writeTerminalLine("-".repeat(50), "terminal-text-muted");
        writeTerminalLine(`• User Input: ${selectedSkills.map(s => skillOriginalNames[s] || s).join(', ')}`);
        writeTerminalLine(`• Overlap: ${topAudit.overlap.map(s => skillOriginalNames[s] || s).join(', ')}`);
        writeTerminalLine(`• Formula: Similarity = DotProduct / (||User|| * ||Role||)`);
        writeTerminalLine(`• Calculation: ${topAudit.dotProduct.toFixed(5)} / (${topAudit.queryMag.toFixed(5)} * ${topAudit.docMag.toFixed(5)}) = ${topAudit.score.toFixed(5)}`);
        writeTerminalLine(`• Angular Match: ${(Math.acos(topMatchScore) * (180 / Math.PI)).toFixed(1)}&deg; offset from User Axis.`);
        writeTerminalLine("=".repeat(50), "terminal-text-yellow");
    } else {
        writeTerminalLine("\n❌ Zero overlap similarity score. Recommend custom keywords.", "terminal-text-red");
    }
    
    // Update vector chart target angles & lengths
    legendMatch1Text.textContent = top3[0] && top3[0].score > 0 ? top3[0].role : '1st Recommendation';
    legendMatch2Text.textContent = top3[1] && top3[1].score > 0 ? top3[1].role : '2nd Recommendation';
    legendMatch3Text.textContent = top3[2] && top3[2].score > 0 ? top3[2].role : '3rd Recommendation';
    
    // Angular offsets: angle = acos(similarity)
    // Splay them: 1st match at +angle, 2nd match at -angle, 3rd match at +angle2 (or similar)
    const a1 = top3[0] && top3[0].score > 0 ? Math.acos(top3[0].score) : 0;
    const a2 = top3[1] && top3[1].score > 0 ? Math.acos(top3[1].score) : 0;
    const a3 = top3[2] && top3[2].score > 0 ? Math.acos(top3[2].score) : 0;
    
    // In degrees
    legendMatch1Angle.innerHTML = top3[0] && top3[0].score > 0 ? `${(a1 * (180 / Math.PI)).toFixed(1)}&deg;` : '--&deg;';
    legendMatch2Angle.innerHTML = top3[1] && top3[1].score > 0 ? `${(a2 * (180 / Math.PI)).toFixed(1)}&deg;` : '--&deg;';
    legendMatch3Angle.innerHTML = top3[2] && top3[2].score > 0 ? `${(a3 * (180 / Math.PI)).toFixed(1)}&deg;` : '--&deg;';
    
    // Save target parameters for rendering (in radians, spreading them out for readability)
    // User is straight up (-Math.PI/2).
    // Let's plot:
    // Match 1: -Math.PI/2 + a1
    // Match 2: -Math.PI/2 - a2
    // Match 3: -Math.PI/2 + a3 * 1.2 (slightly shifted if same angle)
    targetAngles[0] = -Math.PI/2 + a1;
    targetAngles[1] = -Math.PI/2 - a2;
    targetAngles[2] = -Math.PI/2 + (a3 === a1 ? a3 + 0.15 : a3);
    
    targetLengths[0] = top3[0] && top3[0].score > 0 ? top3[0].score * 95 : 0;
    targetLengths[1] = top3[1] && top3[1].score > 0 ? top3[1].score * 95 : 0;
    targetLengths[2] = top3[2] && top3[2].score > 0 ? top3[2].score * 95 : 0;
    
    animateChart();
}

function resetPipelineUI() {
    normalizedSkillsDisplay.innerHTML = `<span class="terminal-text-muted">No inputs to normalize.</span>`;
    mathTableBody.innerHTML = `<tr><td colspan="4" style="text-align: center;" class="terminal-text-muted">No items computed yet.</td></tr>`;
    sortingLeaderboard.innerHTML = `<div class="terminal-text-muted" style="font-size: 0.85rem; text-align: center; padding: 0.5rem 0;">No similarity scoring.</div>`;
    podiumDisplay.innerHTML = `<div class="terminal-text-muted" style="font-size: 0.85rem;">Waiting for top recommendations...</div>`;
    
    legendMatch1Text.textContent = '1st Recommendation';
    legendMatch2Text.textContent = '2nd Recommendation';
    legendMatch3Text.textContent = '3rd Recommendation';
    
    legendMatch1Angle.textContent = '--\u00B0';
    legendMatch2Angle.textContent = '--\u00B0';
    legendMatch3Angle.textContent = '--\u00B0';
    
    const steps = document.querySelectorAll('.pipeline-step');
    steps.forEach(s => s.classList.remove('active'));
    document.getElementById('step-ingest').classList.add('active');
}

function updateUI() {
    // Re-render selected skills tag row
    selectedSkillsContainer.innerHTML = '';
    if (selectedSkills.length === 0) {
        selectedSkillsContainer.innerHTML = `<div class="empty-message">No skills selected. Click pre-set skills or type custom ones below!</div>`;
    } else {
        selectedSkills.forEach(s => {
            const name = skillOriginalNames[s] || s;
            const span = document.createElement('span');
            span.className = 'tag tag-selected';
            span.innerHTML = `
                ${name}
                <i class="fa-solid fa-circle-xmark" onclick="removeSelectedSkill('${s}')" title="Remove skill"></i>
            `;
            selectedSkillsContainer.appendChild(span);
        });
    }
    
    // Highlight presets
    const presetTags = presetSkillsContainer.querySelectorAll('.tag');
    presetTags.forEach(tag => {
        const text = tag.textContent.toLowerCase();
        if (selectedSkills.includes(text)) {
            tag.classList.add('selected');
        } else {
            tag.classList.remove('selected');
        }
    });
    
    // Run evaluation pipeline
    runRecommendationEngine();
}

// 4. Polar Chart Canvas Rendering
function animateChart() {
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
    
    let isDone = true;
    const speed = 0.08;
    
    for (let i = 0; i < 3; i++) {
        const diffAngle = targetAngles[i] - currentAngles[i];
        const diffLen = targetLengths[i] - currentLengths[i];
        
        if (Math.abs(diffAngle) > 0.01) {
            currentAngles[i] += diffAngle * speed;
            isDone = false;
        } else {
            currentAngles[i] = targetAngles[i];
        }
        
        if (Math.abs(diffLen) > 0.1) {
            currentLengths[i] += diffLen * speed;
            isDone = false;
        } else {
            currentLengths[i] = targetLengths[i];
        }
    }
    
    drawVectorChart();
    
    if (!isDone) {
        animationFrameId = requestAnimationFrame(animateChart);
    }
}

function drawVectorChart() {
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = 100;
    
    ctx.clearRect(0, 0, width, height);
    
    // 1. Draw polar concentric background circles
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let r = 25; r <= radius; r += 25) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
        ctx.stroke();
        
        // Draw score markings (25%, 50%, 75%, 100%)
        ctx.fillStyle = 'var(--text-muted)';
        ctx.font = '7px Space Mono';
        ctx.fillText(`${r}%`, centerX + 2, centerY - r + 8);
    }
    
    // 2. Draw cross-axis grid lines
    ctx.beginPath();
    ctx.moveTo(centerX - radius - 10, centerY);
    ctx.lineTo(centerX + radius + 10, centerY);
    ctx.moveTo(centerX, centerY - radius - 10);
    ctx.lineTo(centerX, centerY + radius + 10);
    ctx.stroke();
    
    // 3. Draw User Vector (Reference Axis pointing at -90 degrees, i.e. straight up)
    // If selectedSkills.length > 0, make it bright green, else faded green
    const hasSkills = selectedSkills.length > 0;
    const userLen = hasSkills ? 95 : 0;
    const userColor = hasSkills ? '#00ff87' : 'rgba(0, 255, 135, 0.2)';
    
    ctx.strokeStyle = userColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX, centerY - userLen);
    ctx.stroke();
    
    // Draw User Arrow Tip
    if (hasSkills) {
        ctx.fillStyle = userColor;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - userLen);
        ctx.lineTo(centerX - 5, centerY - userLen + 8);
        ctx.lineTo(centerX + 5, centerY - userLen + 8);
        ctx.fill();
    }
    
    // 4. Draw Recommendation Vectors
    const colors = ['#00f2fe', '#4facfe', '#fefe00'];
    
    for (let i = 0; i < 3; i++) {
        const len = currentLengths[i];
        if (len <= 0) continue;
        
        const angle = currentAngles[i];
        const tipX = centerX + Math.cos(angle) * len;
        const tipY = centerY + Math.sin(angle) * len;
        
        // Draw line
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        
        // Draw arrow tip
        ctx.fillStyle = colors[i];
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw dotted projection line back to User reference axis
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(centerX, tipY);
        ctx.stroke();
        ctx.setLineDash([]);
    }
}

// Global functions for inline Event handlers
window.removeSelectedSkill = removeSelectedSkill;

// Start initialization on window load
window.addEventListener('DOMContentLoaded', init);
