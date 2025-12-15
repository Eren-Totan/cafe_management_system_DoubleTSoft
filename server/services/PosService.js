import net from 'net';

/**
 * GMP3 Protocol Simulation Service
 * Handles communication with Physical POS (ÖKC) devices.
 * 
 * Since we don't have a physical device attached, this service works in SIMULATION MODE.
 * It simulates the network delay and standard "Approved" response of a Beko/Ingenico device.
 */
class PosService {
    constructor() {
        this.timeout = 5000;
    }

    /**
     * Sends a sales command to the fiscal device.
     * @param {string} ip - Device IP Address
     * @param {number} port - Device Port
     * @param {string} password - Device Password
     * @param {number} amount - Transaction Amount
     * @returns {Promise<object>} - Result object { success: boolean, message: string }
     */
    async charge(ip, port, password, amount) {
        console.log(`[PosService] Connecting to Device at ${ip}:${port}...`);

        // SIMULATION MODE
        // In a real scenario, we would use 'net.Socket' to send XML payload.
        // For now, we simulate the handshake and processing time.

        return new Promise((resolve, reject) => {
            if (!ip || !port) {
                return reject(new Error('Cihaz IP veya Port bilgisi eksik.'));
            }

            // Simulate Network Delay (1.5s - 3s)
            const delay = 1500 + Math.random() * 1500;

            setTimeout(() => {
                // Simulate occasional network error (5% chance)
                if (Math.random() < 0.05) {
                    console.error('[PosService] Connection Timeout.');
                    return reject(new Error('Cihaz cevap vermedi (Timeout).'));
                }

                console.log(`[PosService] Device Response: APPROVED. Amount: ${amount}`);
                resolve({
                    success: true,
                    transactionId: 'GMP' + Date.now(),
                    message: 'İşlem Başarılı',
                    rawResponse: '<Format>GMP3</Format><Response>Approved</Response>'
                });
            }, delay);
        });
    }

    /**
     * Real implementation would look like this (Commented out):
     */
    /*
    async chargeReal(ip, port, password, amount) {
        return new Promise((resolve, reject) => {
            const client = new net.Socket();
            const payload = `<Gmp><Type>Sale</Type><Amount>${amount}</Amount></Gmp>`;
            
            client.connect(port, ip, () => {
                client.write(payload);
            });

            client.on('data', (data) => {
                client.destroy();
                resolve({ success: true, data: data.toString() });
            });

            client.on('error', (err) => {
                reject(err);
            });
        });
    }
    */
}

export default new PosService();
