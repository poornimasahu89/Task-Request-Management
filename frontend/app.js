/* ==========================================================================
   app.js — Connects the frontend UI to the FastAPI + MongoDB backend
   ========================================================================== */

// ---- CONFIG ----------------------------------------------------------------
const API_BASE = "http://127.0.0.1:8000/api/v1/requests";

let allNotes = [];

// ---- DOM ELEMENTS ------------------------------------------------------------
const navButtons = document.querySelectorAll(".nav-item");
const tabSections = document.querySelectorAll(".tab-content");
const sectionTitle = document.getElementById("current-section-title");
const sectionDesc = document.getElementById("current-section-desc");
const apiUrlBadge = document.getElementById("api-endpoint-url");

const noteForm = document.getElementById("note-form");
const titleInput = document.getElementById("note-title");
const tagInput = document.getElementById("note-tag");
const contentInput = document.getElementById("note-content");
const titleError = document.getElementById("title-error");
const contentError = document.getElementById("content-error");
const resetBtn = document.getElementById("btn-reset-form");

const notesLoading = document.getElementById("notes-loading");
const notesEmpty = document.getElementById("notes-empty");
const notesGrid = document.getElementById("notes-grid");
const searchInput = document.getElementById("search-notes");
const refreshBtn = document.getElementById("btn-refresh-notes");

const manageList = document.getElementById("manage-notes-list");
const manageEmpty = document.getElementById("manage-empty");
const manageCountLabel = document.getElementById("manage-count-label");

const toastContainer = document.getElementById("toast-container");

const TAB_INFO = {
    "add-note-section": {
        title: "Add Note",
        desc: "Create notes to test your backend API storage instantly."
    },
    "view-notes-section": {
        title: "View Notes Grid",
        desc: "All notes currently stored in MongoDB via the API."
    },
    "delete-notes-section": {
        title: "Manage & Delete",
        desc: "Remove records permanently from the database."
    }
};

// ---- TAB NAVIGATION ----------------------------------------------------------
navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        const targetId = btn.dataset.tab;

        navButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        tabSections.forEach((section) => {
            section.classList.toggle("active", section.id === targetId);
        });

        sectionTitle.textContent = TAB_INFO[targetId].title;
        sectionDesc.textContent = TAB_INFO[targetId].desc;

        if (targetId === "view-notes-section" || targetId === "delete-notes-section") {
            loadNotes();
        }
    });
});

apiUrlBadge.textContent = API_BASE;

// ---- TOAST NOTIFICATIONS -------------------------------------------------------
function showToast(message, type = "success") {
    const icons = {
        success: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
        error: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
        warning: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
        info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>'
    };

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            ${icons[type] || icons.info}
        </svg>
        <span class="toast-message">${message}</span>
    `;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("toast-fade-out");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ---- API CALLS ----------------------------------------------------------------
async function createNote(payload) {
    const response = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to create note");
    }
    return response.json();
}

async function fetchNotes() {
    const response = await fetch(API_BASE);
    if (!response.ok) throw new Error("Failed to fetch notes");
    return response.json();
}

async function updateNote(id, payload) {
    const response = await fetch(`${API_BASE}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error("Failed to update note");
    return response.json();
}

async function deleteNote(id) {
    const response = await fetch(`${API_BASE}/${id}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Failed to delete note");
    return response.json();
}

// ---- FORM SUBMISSION (CREATE) --------------------------------------------------
noteForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const title = titleInput.value.trim();
    const content = contentInput.value.trim();
    const tag = tagInput.value.trim() || "General";
    const colorInput = document.querySelector('input[name="note-color"]:checked');
    const color = colorInput ? colorInput.value : "indigo";

    let hasError = false;
    if (!title) {
        titleError.style.display = "block";
        hasError = true;
    } else {
        titleError.style.display = "none";
    }
    if (!content) {
        contentError.style.display = "block";
        hasError = true;
    } else {
        contentError.style.display = "none";
    }
    if (hasError) return;

    const payload = {
        title: title,
        description: content,
        department: tag,
        color: color,
        is_completed: false
    };

    const submitBtn = document.getElementById("btn-submit-note");
    submitBtn.disabled = true;

    try {
        await createNote(payload);
        showToast("Note created successfully!", "success");
        noteForm.reset();
        tagInput.value = "General";
    } catch (err) {
        showToast(err.message || "Something went wrong", "error");
    } finally {
        submitBtn.disabled = false;
    }
});

resetBtn.addEventListener("click", () => {
    noteForm.reset();
    tagInput.value = "General";
    titleError.style.display = "none";
    contentError.style.display = "none";
});

// ---- LOAD & RENDER NOTES (READ) -------------------------------------------------
async function loadNotes() {
    notesLoading.style.display = "flex";
    notesEmpty.style.display = "none";
    notesGrid.style.display = "none";

    try {
        allNotes = await fetchNotes();
        renderNotesGrid(allNotes);
        renderManageTable(allNotes);
    } catch (err) {
        showToast("Could not load notes. Is the API running?", "error");
        allNotes = [];
        renderNotesGrid([]);
        renderManageTable([]);
    } finally {
        notesLoading.style.display = "none";
    }
}

function formatDate(isoString) {
    if (!isoString) return "—";
    const d = new Date(isoString);
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function renderNotesGrid(notes) {
    if (!notes.length) {
        notesGrid.style.display = "none";
        notesEmpty.style.display = "block";
        return;
    }

    notesEmpty.style.display = "none";
    notesGrid.style.display = "grid";

    notesGrid.innerHTML = notes.map((note) => {
        const theme = note.color || "indigo";
        const tag = note.department || "General";
        const completed = note.is_completed;

        return `
            <div class="note-card theme-${theme}" data-id="${note.id}">
                <div class="note-header">
                    <span class="note-tag">${escapeHtml(tag)}</span>
                    <span class="note-date">${formatDate(note.created_at)}</span>
                </div>
                <h4 class="note-title">${escapeHtml(note.title)}</h4>
                <p class="note-body">${escapeHtml(note.description)}</p>
                <div class="note-footer">
                    <span class="note-card-id">#${note.id.slice(-6)}</span>
                    <label class="status-toggle" style="display:flex;align-items:center;gap:0.4rem;font-size:0.8rem;color:var(--text-secondary);cursor:pointer;">
                        <input type="checkbox" class="toggle-complete" data-id="${note.id}" ${completed ? "checked" : ""} />
                        ${completed ? "Completed" : "Pending"}
                    </label>
                    <button class="btn-card-delete" data-id="${note.id}" title="Delete note">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }).join("");

    notesGrid.querySelectorAll(".btn-card-delete").forEach((btn) => {
        btn.addEventListener("click", () => handleDelete(btn.dataset.id));
    });

    notesGrid.querySelectorAll(".toggle-complete").forEach((checkbox) => {
        checkbox.addEventListener("change", () => handleToggleComplete(checkbox.dataset.id, checkbox.checked));
    });
}

function renderManageTable(notes) {
    manageCountLabel.textContent = `${notes.length} total note${notes.length === 1 ? "" : "s"}`;

    if (!notes.length) {
        manageList.innerHTML = "";
        manageEmpty.style.display = "block";
        return;
    }

    manageEmpty.style.display = "none";
    manageList.innerHTML = notes.map((note) => `
        <tr data-id="${note.id}">
            <td><code>${note.id}</code></td>
            <td class="table-title">${escapeHtml(note.title)}</td>
            <td>${escapeHtml(note.department || "General")}</td>
            <td>${formatDate(note.created_at)}</td>
            <td class="actions-col">
                <button class="btn-table-delete" data-id="${note.id}">Delete</button>
            </td>
        </tr>
    `).join("");

    manageList.querySelectorAll(".btn-table-delete").forEach((btn) => {
        btn.addEventListener("click", () => handleDelete(btn.dataset.id));
    });
}

// ---- ACTIONS: DELETE & TOGGLE STATUS (UPDATE) -----------------------------------
async function handleDelete(id) {
    try {
        await deleteNote(id);
        showToast("Note deleted successfully.", "success");
        await loadNotes();
    } catch (err) {
        showToast("Failed to delete note.", "error");
    }
}

async function handleToggleComplete(id, isCompleted) {
    try {
        await updateNote(id, { is_completed: isCompleted, status: isCompleted ? "completed" : "pending" });
        showToast(`Marked as ${isCompleted ? "Completed" : "Pending"}.`, "info");
        await loadNotes();
    } catch (err) {
        showToast("Failed to update status.", "error");
    }
}

// ---- SEARCH / FILTER ------------------------------------------------------------
searchInput.addEventListener("input", () => {
    const query = searchInput.value.toLowerCase().trim();
    const filtered = allNotes.filter((note) =>
        note.title.toLowerCase().includes(query) ||
        (note.department || "").toLowerCase().includes(query)
    );
    renderNotesGrid(filtered);
});

refreshBtn.addEventListener("click", loadNotes);

// ---- SMALL UTILITY: escape HTML to prevent injection ---------------------------
function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
}

// ---- INITIAL LOAD ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", loadNotes);