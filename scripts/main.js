// Configuration
const API_BASE_URL = 'http://localhost:9001';
const REFRESH_INTERVAL = 3000; // 3 secondes

// État de l'application
const state = {
    utilisateur: {
        pseudo: "Dallas@ole.me"
    },
    utilisateurs: ['Bobbi', 'Bibbo'],
    messages: [],
    timers: {
        users: null,
        messages: null
    },
    currentConversation: null
};

// Utilitaires
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function clearTimer(timerName) {
    if (state.timers[timerName]) {
        clearInterval(state.timers[timerName]);
        state.timers[timerName] = null;
    }
}

// Gestion du formulaire
function ecouteSubmitMessage() {
    const form = document.getElementById('saisie-message');
    form.addEventListener('submit', (ev) => {
        // Évite que la page se recharge
        ev.preventDefault();
        const noeudChampMessage = document.getElementById('champ-message-en-cours');
        const messageAEnvoyer = noeudChampMessage.value;

        if (!messageAEnvoyer.trim()) {
            return; // Ignore les messages vides
        }

        const noeudMessages = document.querySelector('#conversation-courante .messages');

        // TODO: Envoyer le message au serveur via POST
        state.messages.push({
            contenu: messageAEnvoyer,
            auteur: state.utilisateur.pseudo,
            date: new Date().toISOString()
        });

        // On vide le champ de saisie pour le prochain message
        noeudChampMessage.value = '';

        // Rafraîchir l'affichage
        afficheListeMessages(state.messages);

        // Scrolle tout en bas de la fenêtre de conversation
        noeudMessages.scrollTop = noeudMessages.scrollHeight;
    });
}

// Initialisation
function start() {
    document.getElementById('champ-message-en-cours').focus();

    // Écoute d'événements/interactions
    const messagesContainer = document.querySelector('#conversation-courante .messages');
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    ecouteSubmitMessage();

    // Affichage initial
    afficheListeUtilisateurs(state.utilisateurs);

    // Timer pour rafraîchir la liste des utilisateurs toutes les 5 secondes
    clearTimer('users');
    state.timers.users = setInterval(() => {
        afficheListeUtilisateurs(state.utilisateurs);
    }, 5000);
}

function afficheListeUtilisateurs(listeUtilisateurs) {
    const usersContainer = document.getElementById('users');

    // Optimisation: créer un fragment pour minimiser les reflows
    const fragment = document.createDocumentFragment();

    for (let utilisateur of listeUtilisateurs) {
        let noeudUtilisateur = document.createElement('li');
        noeudUtilisateur.classList.add('user');
        noeudUtilisateur.textContent = utilisateur; // textContent est plus sûr que innerText
        noeudUtilisateur.addEventListener('click', () => {
            ouvrirConversation(utilisateur);
        });
        fragment.appendChild(noeudUtilisateur);
    }

    // Une seule manipulation du DOM
    usersContainer.innerHTML = '';
    usersContainer.appendChild(fragment);
}

function afficheListeMessages(listeMessages) {
    const messagesContainer = document.querySelector('#conversation-courante > .messages');

    // Optimisation: créer un fragment pour minimiser les reflows
    const fragment = document.createDocumentFragment();

    for (let message of listeMessages) {
        let noeudMessage = document.createElement('p');
        noeudMessage.classList.add('message');

        if (message.auteur === state.utilisateur.pseudo) {
            noeudMessage.classList.add('mon');
        }

        // Protection XSS: échapper le contenu HTML
        const contenuEscaped = escapeHtml(message.contenu);
        const auteurEscaped = escapeHtml(message.auteur);

        // Créer les éléments de manière sûre
        const contenuSpan = document.createElement('span');
        contenuSpan.textContent = message.contenu;

        const br = document.createElement('br');

        const infoSpan = document.createElement('span');
        infoSpan.style.fontSize = '0.8em';
        infoSpan.style.opacity = '0.7';

        if (message.date) {
            const dateMessage = new Date(message.date);
            infoSpan.textContent = dateMessage.toLocaleDateString() + ' ' +
                                  dateMessage.toLocaleTimeString() + ' | ' + message.auteur;
        } else {
            infoSpan.textContent = message.auteur;
        }

        noeudMessage.appendChild(contenuSpan);
        noeudMessage.appendChild(br);
        noeudMessage.appendChild(infoSpan);

        fragment.appendChild(noeudMessage);
    }

    // Une seule manipulation du DOM
    messagesContainer.innerHTML = '';
    messagesContainer.appendChild(fragment);

    // Auto-scroll vers le bas
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function getMessages(nomConversation) {
    state.messages.splice(0, state.messages.length);

    // On doit ici spécifier une URL qui retournera les informations demandées
    fetch(`${API_BASE_URL}/messages.php?conversation=${encodeURIComponent(nomConversation)}`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(comments => {
            // On peut manipuler notre objet "comments"
            for (let i = 0; i < comments.length; i++) {
                const commentaireCourrant = {
                    contenu: comments[i].body,
                    auteur: comments[i].name, // Utiliser 'name' (pseudo) au lieu de 'email'
                    date: comments[i].date_message || null // Utiliser la vraie date si disponible
                };
                state.messages.push(commentaireCourrant);
            }

            // Rafraîchir l'affichage après avoir récupéré les messages
            afficheListeMessages(state.messages);
        })
        .catch(error => {
            console.error('Erreur lors de la récupération des messages:', error);
            // Afficher un message d'erreur à l'utilisateur
            const messagesContainer = document.querySelector('#conversation-courante > .messages');
            messagesContainer.innerHTML = `
                <p style="color: #ff6b6b; text-align: center; padding: 20px;">
                    Erreur lors du chargement des messages. Veuillez réessayer.
                </p>
            `;
        });
}

function ouvrirConversation(nomDeLaConversation) {
    // Sauvegarder la conversation actuelle
    state.currentConversation = nomDeLaConversation;

    // Afficher le nom de la conversation dans la barre de titre
    const titreElement = document.querySelector('#conversation-courante .titre');
    titreElement.textContent = nomDeLaConversation;

    // Arrêter le timer précédent pour éviter les fuites mémoire
    clearTimer('messages');

    // Récupérer/afficher les messages de ladite conversation
    getMessages(nomDeLaConversation.toLowerCase());

    // Timer pour rafraîchir les messages toutes les 3 secondes
    state.timers.messages = setInterval(() => {
        if (state.currentConversation === nomDeLaConversation) {
            getMessages(nomDeLaConversation.toLowerCase());
        }
    }, REFRESH_INTERVAL);
}

// Nettoyage lors de la fermeture de la page
window.addEventListener('beforeunload', () => {
    clearTimer('users');
    clearTimer('messages');
});

// Démarrer l'application
start();
