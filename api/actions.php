<?php
require_once 'config.php';

$action = $_GET['action'] ?? '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);

    try {
        if ($action === 'reportEvent') {
            $stmt = $pdo->prepare("INSERT INTO Disaster_Event (Type, Location, Severity, Start_Date) VALUES (?, ?, ?, NOW())");
            $stmt->execute([$input['type'], $input['location'], $input['severity']]);
            sendResponse('success', 'Event reported successfully');

        } elseif ($action === 'submitDonation') {
            $stmt = $pdo->prepare("INSERT INTO Donation (Amount, Donor_ID, Event_ID, Payment_Method) VALUES (?, ?, ?, ?)");
            $stmt->execute([$input['amount'], $input['donor_id'], $input['event_id'], $input['payment_method']]);
            sendResponse('success', 'Donation received. Thank you!');

        } elseif ($action === 'addShelter') {
            $stmt = $pdo->prepare("INSERT INTO Shelter (Name, Location, Capacity, Current_Occupancy, Event_ID) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$input['name'], $input['location'], $input['capacity'], $input['occupancy'], $input['event_id']]);
            sendResponse('success', 'Shelter added successfully');

        } elseif ($action === 'updateEvent') {
            $stmt = $pdo->prepare("UPDATE Disaster_Event SET Type = ?, Location = ?, Severity = ?, Status = ? WHERE Event_ID = ?");
            $stmt->execute([$input['type'], $input['location'], $input['severity'], $input['status'], $input['event_id']]);
            sendResponse('success', 'Event updated successfully');

        } elseif ($action === 'deleteEvent') {
            $stmt = $pdo->prepare("DELETE FROM Disaster_Event WHERE Event_ID = ?");
            $stmt->execute([$input['event_id']]);
            sendResponse('success', 'Event deleted successfully');

        } elseif ($action === 'updateShelter') {
            $stmt = $pdo->prepare("UPDATE Shelter SET Name = ?, Location = ?, Capacity = ?, Current_Occupancy = ?, Event_ID = ? WHERE Shelter_ID = ?");
            $stmt->execute([$input['name'], $input['location'], $input['capacity'], $input['occupancy'], $input['event_id'], $input['shelter_id']]);
            sendResponse('success', 'Shelter updated successfully');

        } elseif ($action === 'deleteShelter') {
            $stmt = $pdo->prepare("DELETE FROM Shelter WHERE Shelter_ID = ?");
            $stmt->execute([$input['shelter_id']]);
            sendResponse('success', 'Shelter deleted successfully');

        } elseif ($action === 'updateResource') {
            $stmt = $pdo->prepare("UPDATE Resource SET Name = ?, Category = ?, Quantity_Available = ?, Unit = ? WHERE Resource_ID = ?");
            $stmt->execute([$input['name'], $input['category'], $input['quantity'], $input['unit'], $input['resource_id']]);
            sendResponse('success', 'Resource updated successfully');

        } elseif ($action === 'deleteResource') {
            $stmt = $pdo->prepare("DELETE FROM Resource WHERE Resource_ID = ?");
            $stmt->execute([$input['resource_id']]);
            sendResponse('success', 'Resource deleted successfully');

        } elseif ($action === 'addAssignment') {
            $stmt = $pdo->prepare("INSERT INTO Volunteer_Assignment (Task_Description, Shift_Date, Status, Volunteer_ID, Event_ID) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$input['description'], $input['date'], $input['status'], $input['volunteer_id'], $input['event_id']]);
            sendResponse('success', 'Assignment created successfully');

        } elseif ($action === 'updateAssignment') {
            $stmt = $pdo->prepare("UPDATE Volunteer_Assignment SET Task_Description = ?, Shift_Date = ?, Status = ?, Volunteer_ID = ?, Event_ID = ? WHERE Assignment_ID = ?");
            $stmt->execute([$input['description'], $input['date'], $input['status'], $input['volunteer_id'], $input['event_id'], $input['assignment_id']]);
            sendResponse('success', 'Assignment updated successfully');

        } elseif ($action === 'deleteAssignment') {
            $stmt = $pdo->prepare("DELETE FROM Volunteer_Assignment WHERE Assignment_ID = ?");
            $stmt->execute([$input['assignment_id']]);
            sendResponse('success', 'Assignment deleted successfully');

        } elseif ($action === 'updateDonation') {
            $stmt = $pdo->prepare("UPDATE Donation SET Amount = ?, Payment_Method = ?, Donor_ID = ?, Event_ID = ? WHERE Donation_ID = ?");
            $stmt->execute([$input['amount'], $input['payment_method'], $input['donor_id'], $input['event_id'], $input['donation_id']]);
            sendResponse('success', 'Donation updated successfully');

        } elseif ($action === 'deleteDonation') {
            $stmt = $pdo->prepare("DELETE FROM Donation WHERE Donation_ID = ?");
            $stmt->execute([$input['donation_id']]);
            sendResponse('success', 'Donation deleted successfully');

        } elseif ($action === 'addRequest') {
            $stmt = $pdo->prepare("INSERT INTO Relief_Request (Resource_ID, Quantity, Status, Event_ID, Officer_ID) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$input['resource_id'], $input['quantity'], $input['status'], $input['event_id'], $input['officer_id']]);
            sendResponse('success', 'Request submitted successfully');

        } elseif ($action === 'updateRequest') {
            $stmt = $pdo->prepare("UPDATE Relief_Request SET Resource_ID = ?, Quantity = ?, Status = ?, Event_ID = ?, Officer_ID = ? WHERE Request_ID = ?");
            $stmt->execute([$input['resource_id'], $input['quantity'], $input['status'], $input['event_id'], $input['officer_id'], $input['request_id']]);
            sendResponse('success', 'Request updated successfully');

        } elseif ($action === 'deleteRequest') {
            $stmt = $pdo->prepare("DELETE FROM Relief_Request WHERE Request_ID = ?");
            $stmt->execute([$input['request_id']]);
            sendResponse('success', 'Request deleted successfully');

        } elseif ($action === 'addResource') {
            $stmt = $pdo->prepare("INSERT INTO Resource (Name, Category, Quantity_Available, Unit) VALUES (?, ?, ?, ?)");
            $stmt->execute([$input['name'], $input['category'], $input['quantity'], $input['unit']]);
            sendResponse('success', 'Resource added to inventory');
        }
        // Add more actions as needed...
        
    } catch (\Exception $e) {
        sendResponse('error', $e->getMessage());
    }
}

sendResponse('error', 'Invalid action or request method');
?>
