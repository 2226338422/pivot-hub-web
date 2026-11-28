<template>
  <div class="login-container">
    <aside class="brand">
      <div class="brand-grid"></div>
      <div class="brand-inner">
        <div class="logo">
          <div class="logo-mark">枢</div>
          <div class="logo-name">枢集</div>
        </div>
        <div class="hero">
          <h1>每个人，<br />都有自己的枢集</h1>
          <p>你会看到什么、能用什么，都按你的需要安排好。打开就是顺手的样子，让日常更省心。</p>
          <div class="hero-stats">
            <div>
              <div class="stat-num">专属入口</div>
              <div class="stat-label">打开就是你的</div>
            </div>
            <div>
              <div class="stat-num">各取所需</div>
              <div class="stat-label">需要的都在手边</div>
            </div>
            <div>
              <div class="stat-num">随需而变</div>
              <div class="stat-label">用起来更顺手</div>
            </div>
          </div>
        </div>
        <div class="brand-foot">枢集 · 你的线上空间</div>
      </div>
    </aside>

    <main class="panel">
      <div class="form-wrap">
        <div class="mobile-logo">
          <div class="logo-mark">枢</div>
          <span>枢集</span>
        </div>
        <div class="form-head">
          <h2>欢迎回来</h2>
          <p>使用邮箱验证码登录枢集</p>
        </div>
        <el-form
          ref="loginForm"
          :model="loginForm"
          :rules="loginRules"
          class="login-form"
          label-position="top"
          @submit.native.prevent="handleLogin"
        >
          <el-form-item label="邮箱" prop="email">
            <el-input
              v-model="loginForm.email"
              placeholder="请输入邮箱"
              prefix-icon="el-icon-message"
              autocomplete="email"
              :disabled="loading"
              @keyup.enter.native="handleLogin"
            />
          </el-form-item>
          <el-form-item label="验证码" prop="code">
            <div class="code-row">
              <el-input
                v-model="loginForm.code"
                placeholder="请输入6位验证码"
                prefix-icon="el-icon-lock"
                maxlength="6"
                autocomplete="one-time-code"
                :disabled="loading"
                @keyup.enter.native="handleLogin"
              />
              <el-button
                :loading="sendingCode"
                :disabled="loading || countdown > 0"
                @click="sendCode"
              >
                {{ countdown > 0 ? countdown + '秒后重发' : '发送验证码' }}
              </el-button>
            </div>
          </el-form-item>
          <el-form-item>
            <el-button
              type="primary"
              :loading="loading"
              class="login-btn"
              @click="handleLogin"
            >
              登 录
            </el-button>
          </el-form-item>
        </el-form>
        <div class="login-footer">
          <span>使用邮箱验证码登录</span>
        </div>
      </div>
    </main>
  </div>
</template>

<script>
import { login, sendMailCode } from '@/api/system/auth'
import { getResultData } from '@/utils/result'
import { getLoginTarget } from '@/utils/menu'

export default {
  name: 'LoginView',
  data() {
    return {
      loginForm: {
        email: '',
        code: ''
      },
      loginRules: {
        email: [
          { required: true, message: '请输入邮箱', trigger: 'blur' },
          { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
        ],
        code: [
          { required: true, message: '请输入验证码', trigger: 'blur' },
          { pattern: /^\d{6}$/, message: '验证码必须为6位数字', trigger: 'blur' }
        ]
      },
      loading: false,
      sendingCode: false,
      countdown: 0,
      codeDeadline: 0,
      codeTimer: null
    }
  },
  beforeDestroy() {
    clearInterval(this.codeTimer)
  },
  methods: {
    normalizeForm() {
      this.loginForm.email = this.loginForm.email.trim().toLowerCase()
      this.loginForm.code = this.loginForm.code.trim()
    },
    errorMessage(error, fallback) {
      return (error.response && error.response.data && error.response.data.msg) ||
        (error.response ? fallback : error.message) ||
        fallback
    },
    async sendCode() {
      if (this.sendingCode || this.countdown > 0 || this.loading) return
      this.sendingCode = true
      this.normalizeForm()
      try {
        const valid = await new Promise(resolve => {
          this.$refs.loginForm.validateField('email', message => resolve(!message))
        })
        if (!valid) return
        getResultData(await sendMailCode(this.loginForm.email))
        if (this._isDestroyed) return
        this.$message.success('验证码已发送，请查收邮件')
        this.codeDeadline = Date.now() + 60000
        const tick = () => {
          this.countdown = Math.max(0, Math.ceil((this.codeDeadline - Date.now()) / 1000))
          if (!this.countdown) clearInterval(this.codeTimer)
        }
        clearInterval(this.codeTimer)
        tick()
        this.codeTimer = setInterval(tick, 1000)
      } catch (error) {
        if (!this._isDestroyed) {
          this.$message.error(this.errorMessage(error, '验证码发送失败，请稍后重试'))
        }
      } finally {
        this.sendingCode = false
      }
    },
    async handleLogin() {
      if (this.loading) return
      this.loading = true
      this.normalizeForm()
      let loggedIn = false
      let version = this.$store.state.common.authVersion
      try {
        const valid = await this.$refs.loginForm.validate().catch(() => false)
        if (!valid) return
        const tokens = getResultData(await login(this.loginForm))
        if (this._isDestroyed || this.$store.state.common.authVersion !== version) return
        await this.$store.dispatch('common/handleLoginSuccess', tokens)
        loggedIn = true
        version += 1
        if (this.$store.state.common.authVersion !== version) return
        await this.$store.dispatch('system/ensureMenusLoaded')
        if (this.$store.state.common.authVersion !== version || !this.$store.state.common.token) return
        await this.$router.replace(
          getLoginTarget(this.$store.state.system.menuTree, this.$route.query.redirect)
        )
      } catch (error) {
        if (
          error.authChanged ||
          error.authHandled ||
          this._isDestroyed ||
          this.$store.state.common.authVersion !== version
        ) return
        if (loggedIn && this.$store.state.common.token) {
          await this.$router.replace({ path: '/access-state', query: { kind: 'error' } })
        } else {
          this.$message.error(this.errorMessage(error, '登录失败，请检查邮箱和验证码'))
        }
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
<style scoped>
.login-container {
  --indigo-50: #eef2ff;
  --indigo-100: #e0e7ff;
  --indigo-500: #6366f1;
  --indigo-600: #4f46e5;
  --violet-600: #7c3aed;
  --slate-700: #334155;
  --slate-500: #64748b;
  --slate-400: #94a3b8;
  --slate-200: #e2e8f0;
  --slate-100: #f1f5f9;
  display: flex;
  min-height: 100vh;
  background: #fff;
}

.brand {
  position: relative;
  width: 46%;
  min-height: 100vh;
  overflow: hidden;
  padding: 56px 64px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: linear-gradient(150deg, #4338ca 0%, #5b21b6 52%, #7c2d92 100%);
  color: #fff;
}
.brand::before,
.brand::after {
  content: '';
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}
.brand::before {
  width: 520px;
  height: 520px;
  right: -180px;
  top: -160px;
  background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0) 70%);
}
.brand::after {
  width: 620px;
  height: 620px;
  left: -260px;
  bottom: -280px;
  background: radial-gradient(circle at 60% 40%, rgba(167, 139, 250, 0.35), rgba(167, 139, 250, 0) 70%);
}
.brand-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
  background-size: 44px 44px;
  -webkit-mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.9), transparent 80%);
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.9), transparent 80%);
}

.brand-inner {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.logo {
  display: flex;
  align-items: center;
  gap: 14px;
}

.logo-mark {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: linear-gradient(145deg, #818cf8, #a78bfa);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 700;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.4);
}

.logo-name {
  font-size: 21px;
  font-weight: 650;
  letter-spacing: 0.2px;
}

.hero {
  margin-top: auto;
  margin-bottom: auto;
  padding: 40px 0;
}

.hero h1 {
  margin-bottom: 18px;
  font-size: 42px;
  font-weight: 650;
  line-height: 1.25;
  letter-spacing: -0.5px;
}

.hero p {
  max-width: 360px;
  font-size: 16px;
  line-height: 1.8;
  color: rgba(255, 255, 255, 0.72);
}

.hero-stats {
  display: flex;
  gap: 36px;
  margin-top: 40px;
}

.stat-num {
  font-size: 26px;
  font-weight: 650;
  white-space: nowrap;
}

.stat-label {
  margin-top: 4px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  white-space: nowrap;
}

.brand-foot {
  position: relative;
  z-index: 1;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

.panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 32px;
  background: #fff;
}

.form-wrap {
  width: 100%;
  max-width: 396px;
}

.mobile-logo {
  display: none;
}

.form-head {
  margin-bottom: 34px;
}

.form-head h2 {
  margin-bottom: 10px;
  font-size: 28px;
  font-weight: 650;
  letter-spacing: -0.3px;
  color: #0f172a;
}

.form-head p {
  font-size: 14px;
  color: var(--slate-500);
}

.login-form /deep/ .el-form-item {
  margin-bottom: 22px;
}

.login-form /deep/ .el-form-item__label {
  padding-bottom: 9px;
  font-size: 13px;
  font-weight: 500;
  color: var(--slate-700);
}

.login-form /deep/ .el-input__inner {
  height: 50px;
  border-radius: 10px;
  border-color: var(--slate-200);
  font-size: 14px;
  padding-left: 40px;
}

.login-form /deep/ .el-input__icon {
  line-height: 50px;
}

.login-form /deep/ .el-input.is-focus .el-input__inner,
.login-form /deep/ .el-input__inner:focus {
  border-color: var(--indigo-500);
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
}

.code-row {
  display: flex;
  gap: 12px;
}

.code-row .el-input {
  flex: 1;
}

.code-row .el-button {
  min-width: 120px;
  height: 50px;
  margin: 0;
  border-radius: 10px;
  background: var(--indigo-50);
  border-color: var(--indigo-100);
  color: var(--indigo-600);
  font-size: 13px;
}

.code-row .el-button:hover {
  background: #e0e7ff;
  border-color: #c7d2fe;
}

.code-row .el-button.is-disabled {
  background: #f5f7fa;
  border-color: #e4e7ed;
  color: #c0c4cc;
}

.login-btn {
  width: 100%;
  height: 50px;
  margin-top: 6px;
  border: 0;
  border-radius: 10px;
  background: linear-gradient(100deg, var(--indigo-600), var(--violet-600));
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 2px;
  box-shadow: 0 10px 22px rgba(79, 70, 229, 0.26);
}

.login-btn:hover {
  background: linear-gradient(100deg, #4338ca, #6d28d9);
}

.login-footer {
  margin-top: 30px;
  padding-top: 22px;
  border-top: 1px solid var(--slate-100);
  text-align: center;
  color: var(--slate-400);
  font-size: 13px;
}

@media (max-width: 1000px) {
  .brand {
    display: none;
  }

  .panel {
    padding: 32px 24px;
  }

  .mobile-logo {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 32px;
  }

  .mobile-logo .logo-mark {
    width: 38px;
    height: 38px;
    border-radius: 11px;
    background: linear-gradient(145deg, var(--indigo-600), var(--violet-600));
    font-size: 20px;
  }

  .mobile-logo span {
    font-size: 18px;
    font-weight: 650;
    color: #0f172a;
  }
}
</style>
