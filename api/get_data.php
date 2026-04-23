<?php
require_once 'config.php';

$section = $_GET['section'] ?? 'dashboard';

try {
    $data = [];

    if ($section === 'dashboard') {
        // Fetch stats
        $activeEvents = $pdo->query("SELECT COUNT(*) FROM Disaster_Event WHERE Status = 'Active'")->fetchColumn();
        $fullShelters = $pdo->query("SELECT COUNT(*) FROM Shelter WHERE Current_Occupancy >= Capacity")->fetchColumn();
        $urgentRequests = $pdo->query("SELECT COUNT(*) FROM Relief_Request WHERE Status = 'Pending'")->fetchColumn(); // Simplified logic
        
        $data['stats'] = [
            'activeEvents' => $activeEvents,
            'fullShelters' => $fullShelters,
            'urgentRequests' => $urgentRequests
        ];

        // Fetch recent events
        $data['recentEvents'] = $pdo->query("SELECT * FROM Disaster_Event ORDER BY Start_Date DESC LIMIT 5")->fetchAll();

    } elseif ($section === 'events') {
        $data = $pdo->query("SELECT * FROM Disaster_Event ORDER BY Start_Date DESC")->fetchAll();
    } elseif ($section === 'shelters') {
        $data = $pdo->query("SELECT * FROM Shelter")->fetchAll();
    } elseif ($section === 'resources') {
        $data = $pdo->query("SELECT * FROM Resource")->fetchAll();
    } elseif ($section === 'donations') {
        $data['donations'] = $pdo->query("SELECT d.*, u.Name as DonorName FROM Donation d JOIN Users u ON d.Donor_ID = u.User_ID ORDER BY d.Date DESC")->fetchAll();
        
        // Donation stats
        $totalRaised = $pdo->query("SELECT SUM(Amount) FROM Donation")->fetchColumn() ?: 0;
        $totalDonors = $pdo->query("SELECT COUNT(DISTINCT Donor_ID) FROM Donation")->fetchColumn();
        
        $data['stats'] = [
            'totalRaised' => $totalRaised,
            'totalDonors' => $totalDonors,
            'avgDonation' => $totalDonors > 0 ? $totalRaised / $totalDonors : 0
        ];
    } elseif ($section === 'assignments') {
        $data = $pdo->query("SELECT va.*, u.Name as VolunteerName, de.Type as EventType FROM Volunteer_Assignment va JOIN Users u ON va.Volunteer_ID = u.User_ID JOIN Disaster_Event de ON va.Event_ID = de.Event_ID")->fetchAll();
    } elseif ($section === 'requests') {
        $data = $pdo->query("SELECT rr.*, r.Name as ResourceName, u.Name as OfficerName FROM Relief_Request rr JOIN Resource r ON rr.Resource_ID = r.Resource_ID JOIN Users u ON rr.Officer_ID = u.User_ID")->fetchAll();
    } elseif ($section === 'lookups') {
        $data['users'] = $pdo->query("SELECT User_ID, Name, Role FROM Users")->fetchAll();
        $data['events'] = $pdo->query("SELECT Event_ID, Type, Location FROM Disaster_Event")->fetchAll();
        $data['resources'] = $pdo->query("SELECT Resource_ID, Name FROM Resource")->fetchAll();
    }

    sendResponse('success', 'Data fetched', $data);

} catch (\Exception $e) {
    sendResponse('error', $e->getMessage());
}
?>
