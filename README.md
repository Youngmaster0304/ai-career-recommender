# RoboRecommend - AI Career Recommendation System 🎯

RoboRecommend is an educational, interactive implementation of an **AI Career Recommendation System** (Project 3). It utilizes a vector space model to match user-provided skills against a tech career dataset using **TF-IDF** (Term Frequency-Inverse Document Frequency) weights and **Cosine Similarity** (angular vector alignment) calculations built completely from scratch.

This project demonstrates the **Input-Process-Output (IPO)** framework of recommendation systems, providing a Python command-line utility and a high-fidelity web visualization dashboard to inspect the intermediate mathematical calculations in real time.

---

## 🌟 Key Features

*   **Interactive Skills Dashboard**: Select skills from a pre-defined tags cloud or add custom ones. Watch the recommendation system recalculate recommendations in real time!
*   **Vector Space Charting**: View career vector alignments relative to the User Profile Vector on an animated, custom polar coordinate canvas.
*   **4-Step Ranking Pipeline**: Inspect the exact steps taken by the recommendation engine:
    1.  **Ingestion & Normalization**: Normalizing user skills (trimming whitespace, lowercasing, and mapping to the vocabulary index).
    2.  **Scoring (TF-IDF)**: View a live-calculating TF-IDF weight details table for matching skills of the top recommended role.
    3.  **Sorting**: A real-time leaderboard showing all roles sorted by their similarity score.
    4.  **Filtering**: A visual 3D glass podium displaying the final Top 3 career suggestions.
*   **Interactive CSV Editor**: Modify `raw_skills.csv` directly inside the browser text editor and apply updates immediately. Watch how adding/removing skills modifies the dimensionality of the vector space and changes the suggestions!
*   **Python Code Compiler**: A dedicated pane containing the standalone, copy-pasteable Python implementation of the matching engine.
*   **CLI Terminal Simulator**: An embedded monospace terminal showing the output logs of the Python execution.
*   **Standalone Python CLI Utility**: A clean, robust `recommender.py` script to run the recommendation loop directly in your console.

---

## 📁 Repository Files

```
├── raw_skills.csv    # CSV dataset containing tech careers and their skills
├── recommender.py    # Standalone Python recommender CLI loop (from-scratch TF-IDF)
├── index.html        # Main dashboard interface
├── styles.css        # Premium glassmorphic styling sheets & animations
├── app.js            # JavaScript implementation of TF-IDF, Cosine Similarity & polar canvas drawing
└── README.md         # Documentation (this file)
```

---

## 🚀 Running the Project

### 1. Command-Line Recommender (Python)
Run the script using python in your terminal:

```bash
python recommender.py
```

*   **Input**: Enter your skills separated by commas (e.g., `Python, Cloud, Automation` or `JavaScript, React, HTML`).
*   **Output**: Ranks the top 3 tech careers and prints a detailed step-by-step mathematical breakdown of the TF-IDF weights and cosine similarities.
*   **Exit**: Type `exit`, `quit`, or `bye` to terminate the program.

### 2. Interactive Web Dashboard
Open the dashboard directly in your web browser:
*   Double-click `index.html` in your file explorer.
*   *Alternatively*, start a local development server using Python:
    ```bash
    python -m http.server 8000
    ```
    Then visit `http://localhost:8000` in your web browser.

---

## ⚙️ Mathematical Concepts

This recommender system implements a standard vector space information retrieval pipeline:

### 1. Ingestion
Input skills are tokenized, trimmed, and converted to lowercase. The vocabulary is defined as all unique normalized skills in the dataset:
$$V = \{s_1, s_2, \dots, s_n\}$$

### 2. Term Frequency (TF)
For documents (roles), we represent each skill as a term. Since skills are listed at most once per role:
$$TF(t, d) = \frac{1}{\text{Total skills in role } d}$$
For user queries, $TF(t, q)$ is:
$$TF(t, q) = \frac{\text{Count of skill } t \text{ in user inputs}}{\text{Total user input skills}}$$

### 3. Inverse Document Frequency (IDF)
Measures the importance of a skill. Skills that appear in many roles (like *Git* or *Python*) are down-weighted, while niche skills receive higher weights:
$$IDF(t) = \ln\left(\frac{\text{Total Roles}}{\text{Roles with skill } t}\right)$$

### 4. Cosine Similarity (Vector Angle Alignment)
Calculates the angular alignment between the User Profile Vector ($\mathbf{q}$) and a Career Vector ($\mathbf{d}$). It evaluates the dot product divided by the product of their magnitudes:
$$\text{Similarity}(\mathbf{q}, \mathbf{d}) = \cos(\theta) = \frac{\mathbf{q} \cdot \mathbf{d}}{\|\mathbf{q}\| \|\mathbf{d}\|} = \frac{\sum_{t \in V} q_t \cdot d_t}{\sqrt{\sum_{t \in V} q_t^2} \sqrt{\sum_{t \in V} d_t^2}}$$

A similarity of $1.0$ ($0^\circ$ offset) indicates perfect vector alignment, while $0.0$ ($90^\circ$ offset) indicates no matching skills.
