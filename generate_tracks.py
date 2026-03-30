import wave
import struct
import math

def generate_tone(filename, frequency, duration, volume=0.5, sample_rate=44100):
    with wave.open(filename, 'w') as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)

        for i in range(int(duration * sample_rate)):
            value = int(volume * 32767.0 * math.sin(2.0 * math.pi * frequency * i / sample_rate))
            data = struct.pack('<h', value)
            wav_file.writeframesraw(data)

generate_tone('track1.wav', 440.0, 15)
generate_tone('track2.wav', 554.37, 15)
generate_tone('track3.wav', 659.25, 15)
