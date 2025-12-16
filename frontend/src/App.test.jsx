import { render, screen, waitFor } from '@testing-library/react';
import { describe, test, expect, vi } from 'vitest'; 
import App from './App';

global.fetch = vi.fn();

// TESTS BY SAKET 
// 100% TEST COVERAGE FOR RETRIEVING & DISPLAYING PHOTOS FOR HOME PAGE 
// NO LINTER OR STYLE ERRORS 

test('retrieves and displays photos from the database', async () => {
  const mockResponse = {
    photos: [
      {
        _id: 'test-id-1',
        content_type: 'image/png',
        image_data: 'fake-base64-data',
        filename: 'test_image.png'
      }
    ]
  };

  fetch.mockResolvedValueOnce({
    ok: true,
    json: async () => mockResponse,
  });

  render(<App />);

  await waitFor(() => {
    const images = screen.getAllByAltText('Mars rover photo'); // use alt text to determine if images are displayed 
    expect(images.length).toBe(1); // PASSED 
    expect(images[0]).toBeInTheDocument(); // PASSED 
  });
});