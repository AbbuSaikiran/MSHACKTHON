import { GoogleGenAI } from '@google/genai';
import { Pcm24kPlayer } from './liveAudio';

export async function connectGeminiLiveSession({
  ephemeralToken,
  model = 'gemini-3.8-live',
  mode = 'farmer',
  onUserTranscript,
  onAiTranscript,
  onSpeakingChange,
  onToolCall,
  onError,
  onClose,
}) {
  const ai = new GoogleGenAI({
    apiKey: ephemeralToken,
    httpOptions: { apiVersion: 'v1alpha' },
  });

  const player = new Pcm24kPlayer();

  const tools = [
    {
      functionDeclarations: [
        {
          name: 'navigate_app',
          description: 'Navigate the Panta Setu app across mobile or desktop screens',
          behavior: 'NON_BLOCKING',
          parameters: {
            type: 'OBJECT',
            properties: {
              role: { type: 'STRING', description: 'farmer | buyer | centre | admin' },
              tab: { type: 'STRING', description: 'home | crops | voice | orders | search | inventory | overview' },
            },
          },
        },
        {
          name: 'extract_crop_action',
          description: 'Extract crop listing or buyer requirement from multilingual voice',
          behavior: 'NON_BLOCKING',
          parameters: {
            type: 'OBJECT',
            properties: {
              cropName: { type: 'STRING' },
              detectedLanguage: { type: 'STRING' },
              quantityKg: { type: 'NUMBER' },
              pricePerKg: { type: 'NUMBER' },
              location: { type: 'STRING' },
            },
            required: ['cropName', 'quantityKg'],
          },
        },
      ],
    },
  ];

  const session = await ai.live.connect({
    model,
    config: {
      responseModalities: ['AUDIO'],
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      systemInstruction: {
        parts: [
          {
            text:
              `You are Panta Setu Pre-Trained Multilingual Live Voice AI (${mode} assistant). ` +
              'You are grounded in 12 Indian and global languages: Telugu (te), Hindi (hi), Tamil (ta), ' +
              'Kannada (kn), Marathi (mr), Malayalam (ml), Bengali (bn), Gujarati (gu), Punjabi (pa), Odia (or), Urdu (ur), and English (en), plus code-mixed speech (Tenglish/Hinglish). ' +
              'Detect the spoken language automatically, respond warmly in that SAME language in 1-2 short sentences, ' +
              'and call navigate_app (for step navigation like next step, orders, crops, hub, admin, translate) or extract_crop_action when appropriate.',
          },
        ],
      },
      tools,
    },
    callbacks: {
      onmessage: async (msg) => {
        const sc = msg.serverContent;
        if (sc?.interrupted) {
          player.clear();
          onSpeakingChange?.(false);
        }

        if (sc?.modelTurn?.parts) {
          for (const part of sc.modelTurn.parts) {
            if (part.inlineData?.data) {
              onSpeakingChange?.(true);
              player.enqueueBase64Pcm(part.inlineData.data);
            }
          }
        }

        if (sc?.turnComplete) {
          setTimeout(() => onSpeakingChange?.(false), 600);
        }

        if (sc?.inputTranscription?.text) {
          onUserTranscript?.(sc.inputTranscription.text);
        }
        if (sc?.outputTranscription?.text) {
          onAiTranscript?.(sc.outputTranscription.text);
        }

        if (msg.toolCall?.functionCalls) {
          for (const call of msg.toolCall.functionCalls) {
            const toolRes = await onToolCall?.(call);
            session.sendToolResponse({
              functionResponses: [
                {
                  id: call.id,
                  name: call.name,
                  response: toolRes || { ok: true },
                },
              ],
            });
          }
        }
      },
      onerror: (err) => onError?.(err),
      onclose: () => {
        player.clear();
        onClose?.();
      },
    },
  });

  return {
    sendAudioChunk: (base64Pcm16k) => {
      session.sendRealtimeInput({
        audio: { data: base64Pcm16k, mimeType: 'audio/pcm;rate=16000' },
      });
    },
    endAudioTurn: () => {
      session.sendRealtimeInput({ audioStreamEnd: true });
    },
    sendText: (text) => {
      session.sendRealtimeInput({ text });
    },
    close: () => {
      player.clear();
      session.close();
    },
  };
}
