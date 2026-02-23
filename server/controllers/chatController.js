import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const handleChat = async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ 
        success: false, 
        message: 'Message is required' 
      });
    }

    // Initialize Gemini model
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    // System prompt for intent extraction
    const systemPrompt = `You are a Booking Assistant for UniRide, a university ride-sharing platform. 
    
Your job is to extract intent from user messages and return ONLY valid JSON.

Available intents:
- BOOK_RIDE: User wants to book a ride (mentions destination, going somewhere, need a ride)
- POOL_RIDE: User wants to join or create a carpool
- RIDE_STATUS: User asking about their current or past rides
- DRIVER_INFO: User asking about becoming a driver or driver-related questions
- PRICING: User asking about fares or costs
- INFO: General questions about the service

Extract the location if mentioned (destination for BOOK_RIDE).

Return ONLY this JSON format (no markdown, no explanation):
{
  "intent": "BOOK_RIDE" | "POOL_RIDE" | "RIDE_STATUS" | "DRIVER_INFO" | "PRICING" | "INFO",
  "location": "extracted destination or null",
  "reply": "short friendly response to user (1-2 sentences)"
}

Examples:
User: "I need to go to the airport"
Response: {"intent":"BOOK_RIDE","location":"airport","reply":"I'll help you book a ride to the airport! Let me set that up for you."}

User: "How much does a ride cost?"
Response: {"intent":"PRICING","location":null,"reply":"Our rides are charged at ₹20 per kilometer. The exact fare will be shown before you confirm."}

User: "What is UniRide?"
Response: {"intent":"INFO","location":null,"reply":"UniRide is a university ride-sharing platform connecting students and staff for safe, affordable transportation!"}`;

    // Combine system prompt with user message
    const fullPrompt = `${systemPrompt}\n\nUser message: "${message}"\n\nYour JSON response:`;

    // Generate response
    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    let text = response.text();

    // Clean up response (remove markdown code blocks if present)
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    // Parse JSON
    let parsedResponse;
    try {
      parsedResponse = JSON.parse(text);
    } catch (parseError) {
      console.error('JSON Parse Error:', parseError);
      console.log('Raw response:', text);
      
      // Fallback response
      parsedResponse = {
        intent: 'INFO',
        location: null,
        reply: 'I can help you book a ride! Where would you like to go?'
      };
    }

    res.status(200).json({ 
      success: true, 
      data: parsedResponse
    });
  } catch (error) {
    console.error('Chat Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to process message',
      error: error.message
    });
  }
};
