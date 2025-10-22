class NoteApp {
    constructor() {
        this.notes = [];
        this.currentNote = null;
        this.API_BASE = 'http://localhost:5000/api/notes';
        
        this.initializeEventListeners();
        this.loadNotes();
    }

    initializeEventListeners() {
        document.getElementById('newNoteBtn').addEventListener('click', () => this.showNoteForm());
        document.getElementById('saveNoteBtn').addEventListener('click', () => this.saveNote());
        document.getElementById('cancelBtn').addEventListener('click', () => this.hideNoteForm());
        document.getElementById('searchInput').addEventListener('input', (e) => this.searchNotes(e.target.value));
    }

    async loadNotes() {
        try {
            const response = await fetch(this.API_BASE);
            this.notes = await response.json();
            this.renderNotes();
        } catch (error) {
            console.error('Error loading notes:', error);
        }
    }

    async searchNotes(query) {
        if (!query.trim()) {
            this.loadNotes();
            return;
        }
        try {
            const response = await fetch(`${this.API_BASE}/search/${encodeURIComponent(query)}`);
            this.notes = await response.json();
            this.renderNotes();
        } catch (error) {
            console.error('Error searching notes:', error);
        }
    }

    showNoteForm(note = null) {
        this.currentNote = note;
        const form = document.getElementById('noteForm');
        if (note) {
            document.getElementById('noteTitle').value = note.title;
            document.getElementById('noteContent').value = note.content;
            document.getElementById('noteTags').value = note.tags.join(', ');
            document.getElementById('noteCategory').value = note.category;
            document.getElementById('notePinned').checked = note.isPinned;
        } else {
            this.clearForm();
        }
        form.classList.remove('hidden');
    }

    hideNoteForm() {
        document.getElementById('noteForm').classList.add('hidden');
        this.currentNote = null;
        this.clearForm();
    }

    clearForm() {
        document.getElementById('noteTitle').value = '';
        document.getElementById('noteContent').value = '';
        document.getElementById('noteTags').value = '';
        document.getElementById('noteCategory').value = 'General';
        document.getElementById('notePinned').checked = false;
    }

    async saveNote() {
        const noteData = {
            title: document.getElementById('noteTitle').value.trim(),
            content: document.getElementById('noteContent').value.trim(),
            tags: document.getElementById('noteTags').value.split(',').map(tag => tag.trim()).filter(tag => tag),
            category: document.getElementById('noteCategory').value,
            isPinned: document.getElementById('notePinned').checked
        };

        if (!noteData.title || !noteData.content) {
            alert('Please fill in both title and content');
            return;
        }

        try {
            let response;
            if (this.currentNote) {
                response = await fetch(`${this.API_BASE}/${this.currentNote._id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(noteData)
                });
            } else {
                response = await fetch(this.API_BASE, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(noteData)
                });
            }

            if (response.ok) {
                this.hideNoteForm();
                this.loadNotes();
            } else {
                throw new Error('Failed to save note');
            }
        } catch (error) {
            console.error('Error saving note:', error);
            alert('Error saving note. Please try again.');
        }
    }

    async deleteNote(noteId) {
        if (!confirm('Are you sure you want to delete this note?')) return;
        try {
            const response = await fetch(`${this.API_BASE}/${noteId}`, { method: 'DELETE' });
            if (response.ok) this.loadNotes();
            else throw new Error('Failed to delete note');
        } catch (error) {
            console.error('Error deleting note:', error);
            alert('Error deleting note. Please try again.');
        }
    }

    renderNotes() {
        const notesList = document.getElementById('notesList');
        const pinnedNotes = this.notes.filter(note => note.isPinned);
        const otherNotes = this.notes.filter(note => !note.isPinned);

        let html = '';

        if (pinnedNotes.length > 0) {
            html += '<h3>📌 Pinned Notes</h3>';
            pinnedNotes.forEach(note => { html += this.createNoteCard(note); });
            html += '<h3>Other Notes</h3>';
        }
        otherNotes.forEach(note => { html += this.createNoteCard(note); });

        notesList.innerHTML = html || '<p>No notes found. Create your first note!</p>';

        document.querySelectorAll('.note-card').forEach(card => {
            const noteId = card.dataset.noteId;
            card.addEventListener('click', (e) => {
                if (!e.target.classList.contains('delete-btn')) {
                    const note = this.notes.find(n => n._id === noteId);
                    this.showNoteForm(note);
                }
            });
        });

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteNote(btn.dataset.noteId);
            });
        });
    }

    createNoteCard(note) {
        const date = new Date(note.updatedAt).toLocaleDateString();
        return `
            <div class="note-card ${note.isPinned ? 'pinned' : ''}" data-note-id="${note._id}">
                <div class="note-header">
                    <div>
                        <div class="note-title">${this.escapeHtml(note.title)}</div>
                        <span class="note-category">${this.escapeHtml(note.category)}</span>
                    </div>
                </div>
                <div class="note-content">${this.escapeHtml(note.content)}</div>
                ${note.tags.length > 0 ? `
                    <div class="note-tags">
                        ${note.tags.map(tag => `<span class="tag">${this.escapeHtml(tag)}</span>`).join('')}
                    </div>` : ''}
                <div class="note-footer">
                    <span>Last updated: ${date}</span>
                    <div class="note-actions">
                        <button class="delete-btn" data-note-id="${note._id}">Delete</button>
                    </div>
                </div>
            </div>
        `;
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new NoteApp();
});
