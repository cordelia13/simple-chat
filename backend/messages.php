<?php
// Configuration des en-têtes HTTP
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Gestion des requêtes OPTIONS (preflight CORS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Validation de la méthode HTTP
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Méthode non autorisée. Utilisez GET.']);
    exit();
}

// Validation du paramètre conversation
if (!isset($_GET['conversation']) || empty(trim($_GET['conversation']))) {
    http_response_code(400);
    echo json_encode(['error' => 'Le paramètre "conversation" est requis.']);
    exit();
}

try {
    // Connexion à la base de données
    include("db.php");
    $connexion = new PDO($url, $user, $pass);
    $connexion->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $connexion->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

    // Requête SQL avec la date du message
    $req = "SELECT
                0 as PostId,
                message_id as id,
                pseudo as name,
                email,
                message as body,
                date_message
            FROM messages m
            JOIN utilisateurs u ON u.id = m.utilisateur_id
            WHERE conversation = :conv
            ORDER BY date_message ASC";

    $statement = $connexion->prepare($req);
    $param = trim($_GET["conversation"]);
    $statement->execute(["conv" => $param]);
    $resultats = $statement->fetchAll();

    // Retourner les résultats
    echo json_encode($resultats, JSON_UNESCAPED_UNICODE);

} catch (PDOException $exception) {
    // Erreur de base de données
    http_response_code(500);
    error_log("Erreur DB: " . $exception->getMessage());
    echo json_encode(['error' => 'Erreur lors de la récupération des messages.']);
} catch (Exception $exception) {
    // Autres erreurs
    http_response_code(500);
    error_log("Erreur: " . $exception->getMessage());
    echo json_encode(['error' => 'Une erreur est survenue.']);
} finally {
    // Fermeture de la connexion
    $connexion = null;
}
