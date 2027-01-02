import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const isWin = process.platform === 'win32';
const tmp = path.join(root, '.tmp');
const release = process.argv.includes('--release');

function envValue(name) {
  const fromProcess = (process.env[name] || '').trim();
  if (fromProcess) return fromProcess;
  const envPath = path.join(root, '.env.local');
  if (!existsSync(envPath)) return '';
  const text = readFileSync(envPath, 'utf8');
  const match = text.match(new RegExp(`^${name}=(.*)$`, 'm'));
  return match ? match[1].trim().replace(/^['"]|['"]$/g, '') : '';
}

if (release) {
  const url = envValue('VITE_SUPABASE_URL');
  const key = envValue('VITE_SUPABASE_ANON_KEY');
  const placeholder = /xxxx|placeholder|your[-_]|<.*>/i.test(`${url} ${key}`);
  if (!url || !key || placeholder) {
    console.error('Release build requires a real Supabase backend.');
    console.error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local (or the shell environment).');
    console.error('Use the public anon/publishable key only, never the service_role key.');
    process.exit(1);
  }
}

function hasJava(javaHome) {
  if (!javaHome) return false;
  return existsSync(path.join(javaHome, 'bin', isWin ? 'java.exe' : 'java'));
}

function javaMajor(javaHome) {
  try {
    const release = readFileSync(path.join(javaHome, 'release'), 'utf8');
    const match = release.match(/JAVA_VERSION="(\d+)/);
    return match ? Number(match[1]) : 0;
  } catch {
    return 0;
  }
}

function findJdk21() {
  const candidates = [];
  if (process.env.JAVA_HOME) {
    candidates.push(process.env.JAVA_HOME);
    // The installed JDKs are often siblings, e.g. .../jdk/jdk-17 and .../jdk/jdk-21.
    const parent = path.dirname(process.env.JAVA_HOME);
    if (existsSync(parent)) {
      for (const name of readdirSync(parent)) candidates.push(path.join(parent, name));
    }
  }
  if (isWin) {
    for (const cliJdkRoot of [
      path.join(process.env.LOCALAPPDATA || '', 'AndroidCLI', 'jdk'),
      path.join(os.homedir(), 'AppData', 'AndroidCLI', 'jdk'),
    ]) {
      if (existsSync(cliJdkRoot)) {
        for (const name of readdirSync(cliJdkRoot)) candidates.push(path.join(cliJdkRoot, name));
      }
    }
    candidates.push(
      path.join('C:', 'Program Files', 'Android', 'Android Studio', 'jbr'),
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Android Studio', 'jbr'),
    );
  } else {
    for (const dir of ['/usr/lib/jvm', '/Library/Java/JavaVirtualMachines']) {
      if (existsSync(dir)) {
        for (const name of readdirSync(dir)) candidates.push(path.join(dir, name, 'Contents', 'Home'), path.join(dir, name));
      }
    }
  }
  return candidates.find((candidate) => hasJava(candidate) && javaMajor(candidate) >= 21) || '';
}

function findAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    isWin ? path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk') : '',
  ].filter(Boolean);
  return candidates.find((candidate) => existsSync(path.join(candidate, 'platforms'))) || '';
}

const jdk = findJdk21();
if (!jdk) {
  console.error('JDK 21 was not found. Install JDK 21 (or Android Studio) and set JAVA_HOME to it, then retry.');
  process.exit(1);
}
const sdk = findAndroidSdk();
if (!sdk) {
  console.error('Android SDK was not found. Install it and set ANDROID_HOME, then retry.');
  process.exit(1);
}

const env = {
  ...process.env,
  JAVA_HOME: jdk,
  ANDROID_HOME: sdk,
  ANDROID_SDK_ROOT: sdk,
};
const buildEnv = {
  ...env,
  // Keep esbuild's temporary files inside the project; some Windows setups
  // make the system temp folder unwritable for esbuild's cleanup step.
  TEMP: tmp,
  TMP: tmp,
};
mkdirSync(tmp, { recursive: true });

const localProperties = path.join(root, 'android', 'local.properties');
if (!existsSync(localProperties)) {
  writeFileSync(localProperties, `sdk.dir=${sdk.replace(/\\/g, '/')}\n`);
}

function run(command, cwd = root, childEnv = env) {
  execSync(command, { cwd, env: childEnv, stdio: 'inherit', shell: true });
}

try {
  console.log(`Using JDK: ${jdk}`);
  console.log(`Using Android SDK: ${sdk}`);
  console.log('\n1/3 Building the web app...');
  run('npm run build', root, buildEnv);

  console.log('\n2/3 Syncing into the Android project...');
  run('npx cap sync android');

  if (release) {
    const properties = path.join(root, 'android', 'keystore.properties');
    if (!existsSync(properties)) {
      console.error('\nRelease signing needs android/keystore.properties and the .jks upload key.');
      process.exit(1);
    }
    console.log('\n3/3 Building the signed release AAB and APK...');
    run(
      isWin
        ? 'gradlew.bat bundleRelease assembleRelease --no-daemon'
        : './gradlew bundleRelease assembleRelease --no-daemon',
      path.join(root, 'android'),
    );

    const aab = path.join(root, 'android', 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab');
    const apk = path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
    if (existsSync(aab)) {
      console.log(`\nAAB ready: ${aab}`);
      console.log(`Size: ${(statSync(aab).size / 1024 / 1024).toFixed(1)} MB`);
    } else {
      console.error('\nGradle finished but the AAB file was not found.');
      process.exitCode = 1;
    }
    if (existsSync(apk)) {
      console.log(`\nRelease APK ready: ${apk}`);
      console.log(`Size: ${(statSync(apk).size / 1024 / 1024).toFixed(1)} MB`);
    } else {
      console.error('\nGradle finished but the release APK file was not found.');
      process.exitCode = 1;
    }
  } else {
    console.log('\n3/3 Compiling the debug APK...');
    run(isWin ? 'gradlew.bat assembleDebug --no-daemon' : './gradlew assembleDebug --no-daemon', path.join(root, 'android'));

    const apk = path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
    if (existsSync(apk)) {
      console.log(`\nAPK ready: ${apk}`);
      console.log(`Size: ${(statSync(apk).size / 1024 / 1024).toFixed(1)} MB`);
    } else {
      console.error('\nGradle finished but the APK file was not found.');
      process.exitCode = 1;
    }
  }
} finally {
  // The build processes have exited, so the project-local temp folder can go.
  try {
    rmSync(tmp, { recursive: true, force: true });
  } catch {
    // A lingering Java performance file can briefly lock .tmp on Windows;
    // it is safe to leave it, and it is git-ignored.
  }
}
