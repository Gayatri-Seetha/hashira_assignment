const fs = require('fs');

// Helper Functions for BigInt Arithmetic 

/**
 * Parses a string representation of a number in any base into a BigInt.
 * @param {string} strValue The string to parse (e.g., "aed701").
 * @param {number|string} base The numerical base (e.g., 15).
 * @returns {BigInt}
 */
function parseBigInt(strValue, base) {
    const bigBase = BigInt(base);
    let result = 0n;
    for (const char of strValue) {
        // parseInt is safe here for converting single characters.
        const digit = parseInt(char, base);
        result = result * bigBase + BigInt(digit);
    }
    return result;
}

/**
 * Calculates the Greatest Common Divisor (GCD) of two BigInts using the Euclidean algorithm.
 */
function gcd(a, b) {
    a = a > 0n ? a : -a; // Use absolute values
    b = b > 0n ? b : -b;
    while (b) {
        [a, b] = [b, a % b];
    }
    return a;
}


/**
 * Solves for the constant term P(0) using Lagrange interpolation.
 * @param {string} filename The name of the JSON file to process.
 */
function solveFromFile(filename) {
    console.log(`--- Processing ${filename} ---`);
    let jsonData;

    try {
        const fileContent = fs.readFileSync(filename, 'utf8');
        jsonData = JSON.parse(fileContent);
    } catch (error) {
        console.error(`Error reading or parsing ${filename}: ${error.message}\n`);
        return;
    }
    
    // 1. Extract k and the data points
    const k = jsonData.keys.k;
    const points = [];
    
    // Iterate over object keys, skipping "keys", and take the first 'k' points
    for (const key in jsonData) {
        if (key === 'keys') continue;
        if (points.length >= k) break;

        const x = BigInt(key);
        const yData = jsonData[key];
        const y = parseBigInt(yData.value, yData.base);
        
        points.push({ x, y });
    }

    if (points.length < k) {
        console.error(`Error: Not enough points in ${filename} to meet the threshold k=${k}.\n`);
        return;
    }

    // 2. Perform Lagrange Interpolation to find P(0)
    let totalNumerator = 0n;
    let totalDenominator = 1n;

    for (let j = 0; j < k; j++) {
        let basisNumerator = 1n;
        let basisDenominator = 1n;
        
        // Calculate the basis polynomial L_j(0)
        for (let i = 0; i < k; i++) {
            if (i === j) continue;
            
            basisNumerator *= -points[i].x;
            basisDenominator *= (points[j].x - points[i].x);
        }
        
        // Add the current term's fraction to the total
        const termNumerator = points[j].y * basisNumerator;
        const termDenominator = basisDenominator;

        totalNumerator = (totalNumerator * termDenominator) + (termNumerator * totalDenominator);
        totalDenominator = totalDenominator * termDenominator;

        // Simplify the resulting fraction to keep numbers manageable
        const commonDivisor = gcd(totalNumerator, totalDenominator);
        totalNumerator /= commonDivisor;
        totalDenominator /= commonDivisor;
    }

    // 3. Finalize and print the result
    if (totalDenominator < 0n) {
        totalDenominator = -totalDenominator;
        totalNumerator = -totalNumerator;
    }
    
    const result = totalDenominator === 1n ? totalNumerator.toString() : `${totalNumerator} / ${totalDenominator}`;
    console.log(`✅ The calculated secret is: ${result}\n`);
}

// Run the Solver for All Test Cases 
const testFiles = ['testcase1.json', 'testcase2.json'];
testFiles.forEach(solveFromFile);