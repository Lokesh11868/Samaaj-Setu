const express = require('express');
const { createClient } = require('@deepgram/sdk');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Initialize Deepgram client
const deepgram = createClient(process.env.DEEPGRAM_API_KEY || 'your-api-key-here');

// @desc    Transcribe audio using Deepgram API
// @route   POST /api/transcribe
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { audioData, mimeType } = req.body;

    if (!audioData) {
      return res.status(400).json({
        success: false,
        message: 'Audio data is required'
      });
    }

    // Check if Deepgram API key is configured
    if (!process.env.DEEPGRAM_API_KEY) {
      console.warn('[transcribe] DEEPGRAM_API_KEY not set. Using fallback transcription.');
      return res.status(200).json({
        success: true,
        transcript: 'Audio transcription is not configured. Please add your Deepgram API key to enable speech-to-text functionality.',
        message: 'Fallback transcription used'
      });
    }

    try {
      // Convert base64 to buffer
      const audioBuffer = Buffer.from(audioData, 'base64');

      // Deepgram transcription options
      const options = {
        model: 'nova-2',
        language: 'en-US',
        smart_format: true,
        punctuate: true,
        diarize: false,
        filler_words: false,
        utterances: false
      };

      // Transcribe audio using Deepgram
      const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
        audioBuffer,
        {
          ...options,
          mimetype: mimeType || 'audio/webm'
        }
      );

      if (error) {
        throw error;
      }

      // Extract transcript from Deepgram response
      const transcript = result?.results?.channels?.[0]?.alternatives?.[0]?.transcript;

      if (!transcript || transcript.trim() === '') {
        return res.status(200).json({
          success: true,
          transcript: 'Could not transcribe audio clearly. Please try speaking more clearly or check your microphone.',
          message: 'Empty transcription result'
        });
      }

      console.log('Deepgram transcription result:', transcript);

      res.status(200).json({
        success: true,
        transcript: transcript.trim(),
        message: 'Audio transcribed successfully'
      });

    } catch (deepgramError) {
      console.error('Deepgram transcription error:', deepgramError);
      
      // Fallback response
      res.status(200).json({
        success: true,
        transcript: 'Audio transcription temporarily unavailable. Please type your description instead.',
        message: 'Fallback transcription used due to API error'
      });
    }

  } catch (error) {
    console.error('Transcription endpoint error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during transcription'
    });
  }
});

module.exports = router;
