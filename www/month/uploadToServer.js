function postData(inputValue, endpoint) {
    // Create an object with the data you want to send
    const data = {
        input: inputValue // You can structure your data as needed
    };

    // Make the POST request
    return fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': document.querySelector('meta[name="csrf-token"]').content
        },
        body: JSON.stringify(data)
    })
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            return response.json();
        })
        .then(responseData => {
            if (responseData.ok !== true) {
                throw new Error(responseData.error || 'The server did not confirm the save.');
            }
        });
}
