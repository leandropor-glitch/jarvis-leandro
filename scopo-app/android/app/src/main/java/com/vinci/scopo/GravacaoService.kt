package com.vinci.scopo

import android.app.*
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.IBinder
import android.os.PowerManager

/** Mantém o microfone vivo com a tela bloqueada. O Android exige o aviso fixo na barra enquanto grava. */
class GravacaoService : Service() {
    private var trava: PowerManager.WakeLock? = null
    override fun onBind(i: Intent?): IBinder? = null
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("gravacao", "Gravação", NotificationManager.IMPORTANCE_LOW).apply { setSound(null, null) })
        val abre = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        startForeground(1, Notification.Builder(this, "gravacao").setSmallIcon(R.drawable.ic_mic).setContentTitle("Scopo").setContentText("Gravando a reunião").setContentIntent(abre).setOngoing(true).build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
        if (trava == null) trava = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "scopo:gravacao").apply { acquire(12 * 3600_000L) }
        return START_NOT_STICKY
    }
    override fun onDestroy() { trava?.takeIf { it.isHeld }?.release(); super.onDestroy() }
}
